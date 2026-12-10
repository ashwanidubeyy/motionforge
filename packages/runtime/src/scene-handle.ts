import type {
  GroupObject,
  MeshGeometry,
  MeshObject,
  ModelObject,
  PerspectiveCamera as PerspectiveCameraData,
  SceneDocument,
  SceneLight,
  SceneObject,
  StandardMaterial,
  Transform,
} from "@motionforge/schema";
import {
  Color,
  Mesh,
  MeshStandardMaterial,
  type BufferGeometry,
  type Light,
  type Material,
  type Object3D,
  type PerspectiveCamera,
  type Scene,
  type Texture,
} from "three";
import { disposeObject3DDeep } from "./dispose-object3d.js";
import { applyModelMaterials } from "./model-material-apply.js";
import { readShadowsEnabled } from "./scene-renderer-settings.js";
import type { CameraManager } from "./camera-manager.js";
import type { LightingManager } from "./lighting-manager.js";
import {
  applyTextureMaps,
  assignMeshMaterial,
  MaterialRegistry,
  readMeshMaterialId,
} from "./material-registry.js";
import type { ObjectFactory } from "./object-factory.js";
import type { ResourceManager } from "./resource-manager.js";
import { applyTransformToObject3D } from "./transform.js";

type RuntimeMesh = Mesh<BufferGeometry, Material>;

export type DocumentCameraState = {
  id: string;
  fov: number;
  near: number;
  far: number;
  position: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number };
};

export type SceneHandle = {
  scene: Scene;
  camera: PerspectiveCamera;
  getObject: (id: string) => Object3D | undefined;
  readonly objectMap: ReadonlyMap<string, Object3D>;
  applyTransform: (id: string, transform: Transform) => void;
  addObject: (documentObject: SceneObject) => void;
  removeObject: (id: string) => void;
  replaceObject: (documentObject: MeshObject) => void;
  reparentObject: (id: string, parentId: string | null) => void;
  setObjectVisible: (id: string, visible: boolean) => void;
  renameObject: (id: string, name: string) => void;
  replaceGeometry: (id: string, geometry: MeshGeometry) => void;
  setBackgroundColor: (hexColor: string) => void;
  setAspect: (aspect: number) => void;
  setObjectMaterial: (objectId: string, materialId: string) => void;
  updateMaterial: (materialId: string, material: StandardMaterial) => void;
  applyShadowSettings: (enabled: boolean) => void;
  addLight: (light: SceneLight) => void;
  removeLight: (id: string) => void;
  updateLight: (light: SceneLight) => void;
  getLight: (id: string) => Light | undefined;
  updateCamera: (camera: PerspectiveCameraData) => void;
  setActiveCamera: (camera: PerspectiveCameraData) => void;
  getDocumentCamera: () => DocumentCameraState;
  addDisposeHook: (hook: () => void) => void;
  dispose: () => void;
};

export class RuntimeSceneHandle implements SceneHandle {
  readonly scene: Scene;

  readonly camera: PerspectiveCamera;

  private readonly objectFactory: ObjectFactory;

  private readonly materialRegistry: MaterialRegistry;

  private readonly resources: ResourceManager;

  private readonly cameraManager: CameraManager;

  private readonly objects = new Map<string, Object3D>();

  private readonly rootIds: string[];

  private readonly lightingManager: LightingManager | null;

  private disposed = false;

  private readonly disposeHooks: Array<() => void> = [];

  private readonly trackedTextures = new Set<Texture>();

  private shadowsEnabled = true;

  constructor(
    scene: Scene,
    cameraManager: CameraManager,
    objectFactory: ObjectFactory,
    materialRegistry: MaterialRegistry,
    resources: ResourceManager,
    rootIds: string[],
    lightingManager?: LightingManager,
  ) {
    this.scene = scene;
    this.cameraManager = cameraManager;
    this.camera = cameraManager.camera;
    this.objectFactory = objectFactory;
    this.materialRegistry = materialRegistry;
    this.resources = resources;
    this.rootIds = [...rootIds];
    this.lightingManager = lightingManager ?? null;
  }

  get objectMap(): ReadonlyMap<string, Object3D> {
    return this.objects;
  }

  getObject(id: string): Object3D | undefined {
    if (this.disposed) {
      return undefined;
    }
    return this.objects.get(id);
  }

  applyTransform(id: string, transform: Transform): void {
    if (this.disposed) {
      return;
    }
    const object = this.objects.get(id);
    if (object === undefined) {
      return;
    }
    applyTransformToObject3D(object, transform);
  }

  addObject(documentObject: SceneObject): void {
    if (this.disposed) {
      return;
    }
    if (this.objects.has(documentObject.id)) {
      throw new Error(`Object id "${documentObject.id}" already exists`);
    }
    if (documentObject.type === "group") {
      const group = this.objectFactory.createGroup(documentObject);
      this.objects.set(documentObject.id, group);
      this.attachToParent(documentObject.id, documentObject.parentId, group);
      return;
    }
    if (documentObject.type === "model") {
      const placeholder = this.objectFactory.createModelPlaceholder(
        documentObject,
      );
      this.objects.set(documentObject.id, placeholder);
      this.attachToParent(
        documentObject.id,
        documentObject.parentId,
        placeholder,
      );
      return;
    }
    const mesh = this.objectFactory.createMesh(
      documentObject,
      this.materialRegistry.acquire(documentObject.materialId),
    );
    mesh.userData.motionforgeMaterialId = documentObject.materialId;
    this.applyShadowFlagsToObject(mesh);
    this.objects.set(documentObject.id, mesh);
    this.attachToParent(documentObject.id, documentObject.parentId, mesh);
  }

  setObjectVisible(id: string, visible: boolean): void {
    if (this.disposed) {
      return;
    }
    const object = this.requireObject(id);
    object.visible = visible;
  }

  renameObject(id: string, name: string): void {
    if (this.disposed) {
      return;
    }
    const object = this.requireObject(id);
    object.name = name;
  }

  replaceGeometry(id: string, geometry: MeshGeometry): void {
    if (this.disposed) {
      return;
    }
    const existing = this.requireObject(id);
    if (!(existing instanceof Mesh)) {
      throw new Error(`Object "${id}" is not a mesh`);
    }
    const runtimeMesh = existing as RuntimeMesh;
    const children = [...runtimeMesh.children];
    for (const child of children) {
      runtimeMesh.remove(child);
    }
    const parent = runtimeMesh.parent;
    if (parent === null) {
      throw new Error(`Object "${id}" has no parent`);
    }
    const materialId = readMeshMaterialId(runtimeMesh);
    const nextGeometry = this.objectFactory.createGeometry(geometry);
    const nextMesh = new Mesh(nextGeometry, runtimeMesh.material);
    nextMesh.name = runtimeMesh.name;
    nextMesh.visible = runtimeMesh.visible;
    nextMesh.position.copy(runtimeMesh.position);
    nextMesh.quaternion.copy(runtimeMesh.quaternion);
    nextMesh.scale.copy(runtimeMesh.scale);
    nextMesh.userData.motionforgeId = id;
    if (materialId !== undefined) {
      nextMesh.userData.motionforgeMaterialId = materialId;
    }
    this.resources.releaseMeshGeometry(runtimeMesh);
    runtimeMesh.removeFromParent();
    this.objects.set(id, nextMesh);
    parent.add(nextMesh);
    for (const child of children) {
      nextMesh.add(child);
    }
  }

  removeObject(id: string): void {
    if (this.disposed) {
      return;
    }
    const root = this.objects.get(id);
    if (root === undefined) {
      return;
    }

    const idsToRemove: string[] = [];
    root.traverse((node) => {
      const motionforgeId = (node.userData as { motionforgeId?: unknown })
        .motionforgeId;
      if (typeof motionforgeId === "string") {
        idsToRemove.push(motionforgeId);
      }
    });

    for (let index = idsToRemove.length - 1; index >= 0; index -= 1) {
      const removeId = idsToRemove[index];
      if (removeId !== undefined) {
        this.removeMeshEntry(removeId);
      }
    }
  }

  replaceObject(documentObject: MeshObject): void {
    if (this.disposed) {
      return;
    }
    const existing = this.objects.get(documentObject.id);
    if (existing === undefined) {
      this.addObject(documentObject);
      return;
    }
    const detachedChildren = [...existing.children];
    for (const child of detachedChildren) {
      existing.remove(child);
    }
    this.removeMeshEntry(documentObject.id);
    const mesh = this.objectFactory.createMesh(
      documentObject,
      this.materialRegistry.acquire(documentObject.materialId),
    );
    mesh.userData.motionforgeMaterialId = documentObject.materialId;
    this.objects.set(documentObject.id, mesh);
    for (const child of detachedChildren) {
      mesh.add(child);
    }
    this.attachToParent(documentObject.id, documentObject.parentId, mesh);
  }

  reparentObject(objectId: string, parentId: string | null): void {
    if (this.disposed) {
      return;
    }
    const object = this.objects.get(objectId);
    if (object === undefined) {
      return;
    }
    object.removeFromParent();
    const rootIndex = this.rootIds.indexOf(objectId);
    if (rootIndex >= 0) {
      this.rootIds.splice(rootIndex, 1);
    }
    this.attachToParent(objectId, parentId, object);
  }

  setBackgroundColor(hexColor: string): void {
    if (this.disposed) {
      return;
    }
    this.scene.background = new Color(hexColor);
  }

  setAspect(aspect: number): void {
    if (this.disposed) {
      return;
    }
    this.cameraManager.setAspect(aspect);
  }

  setObjectMaterial(objectId: string, materialId: string): void {
    if (this.disposed) {
      return;
    }
    const object = this.objects.get(objectId);
    if (!(object instanceof Mesh)) {
      return;
    }
    assignMeshMaterial(
      object as RuntimeMesh,
      this.materialRegistry,
      materialId,
    );
  }

  updateMaterial(materialId: string, material: StandardMaterial): void {
    if (this.disposed) {
      return;
    }
    this.materialRegistry.updateMaterial(materialId, material);
  }

  applyShadowSettings(enabled: boolean): void {
    if (this.disposed) {
      return;
    }
    this.shadowsEnabled = enabled;
    this.lightingManager?.setShadowsEnabled(enabled);
    this.applyShadowFlagsToObject(this.scene);
  }

  initializeShadowSettings(document: SceneDocument): void {
    this.applyShadowSettings(readShadowsEnabled(document.settings));
  }

  private applyShadowFlagsToObject(object: Object3D): void {
    object.traverse((child) => {
      if (!(child instanceof Mesh)) {
        return;
      }
      if (child.userData.motionforgeEditorShadowReceiver === true) {
        child.castShadow = false;
        child.receiveShadow = this.shadowsEnabled;
        return;
      }
      if (child.userData.motionforgeEditorOnly === true) {
        return;
      }
      child.castShadow = this.shadowsEnabled;
      child.receiveShadow = this.shadowsEnabled;
    });
  }

  syncMaterialTextureMaps(materialId: string): void {
    if (this.disposed) {
      return;
    }
    const source =
      this.materialRegistry.resolveStandardMaterialForHydration(materialId);
    if (source === undefined) {
      return;
    }
    for (const object of this.objects.values()) {
      if (!(object instanceof Mesh)) {
        continue;
      }
      if (readMeshMaterialId(object) !== materialId) {
        continue;
      }
      const target = object.material;
      if (!(target instanceof MeshStandardMaterial) || target === source) {
        continue;
      }
      applyTextureMaps(source, target);
    }
  }

  addLight(light: SceneLight): void {
    if (this.disposed) {
      return;
    }
    const manager = this.requireLighting();
    if (manager.getLight(light.id) !== undefined) {
      throw new Error(`Light id "${light.id}" already exists`);
    }
    if (!manager.insertLight(light)) {
      throw new Error(`Could not add light "${light.id}"`);
    }
  }

  removeLight(id: string): void {
    if (this.disposed) {
      return;
    }
    this.requireLighting().removeLight(id);
  }

  updateLight(light: SceneLight): void {
    if (this.disposed) {
      return;
    }
    const manager = this.requireLighting();
    if (manager.getLight(light.id) === undefined) {
      throw new Error(`Unknown light "${light.id}"`);
    }
    manager.updateLight(light);
  }

  getLight(id: string): Light | undefined {
    if (this.disposed) {
      return undefined;
    }
    return this.lightingManager?.getLight(id);
  }

  updateCamera(camera: PerspectiveCameraData): void {
    if (this.disposed) {
      return;
    }
    this.cameraManager.updateCamera(camera);
  }

  setActiveCamera(camera: PerspectiveCameraData): void {
    if (this.disposed) {
      return;
    }
    this.cameraManager.setActiveCamera(camera);
  }

  getDocumentCamera(): DocumentCameraState {
    const target = this.cameraManager.getTarget();
    return {
      id: this.camera.name,
      fov: this.camera.fov,
      near: this.camera.near,
      far: this.camera.far,
      position: {
        x: this.camera.position.x,
        y: this.camera.position.y,
        z: this.camera.position.z,
      },
      target,
    };
  }

  addDisposeHook(hook: () => void): void {
    if (this.disposed) {
      hook();
      return;
    }
    this.disposeHooks.push(hook);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    for (let index = this.disposeHooks.length - 1; index >= 0; index -= 1) {
      const hook = this.disposeHooks[index];
      hook?.();
    }
    this.disposeHooks.length = 0;
    for (const object of this.objects.values()) {
      object.removeFromParent();
    }
    this.objects.clear();
    this.rootIds.length = 0;
    this.lightingManager?.dispose();
    this.materialRegistry.disposeAll();
    for (const texture of this.trackedTextures) {
      texture.dispose();
    }
    this.trackedTextures.clear();
    this.resources.dispose();
  }

  linkMesh(documentObject: MeshObject, object: Object3D): void {
    if (object instanceof Mesh) {
      object.userData.motionforgeId = documentObject.id;
      object.userData.motionforgeMaterialId = documentObject.materialId;
    }
    this.objects.set(documentObject.id, object);
    this.attachToParent(documentObject.id, documentObject.parentId, object);
  }

  linkGroup(documentObject: GroupObject, object: Object3D): void {
    object.userData.motionforgeId = documentObject.id;
    this.objects.set(documentObject.id, object);
    this.attachToParent(documentObject.id, documentObject.parentId, object);
  }

  linkModel(documentObject: ModelObject, object: Object3D): void {
    object.userData.motionforgeId = documentObject.id;
    this.objects.set(documentObject.id, object);
    this.attachToParent(documentObject.id, documentObject.parentId, object);
  }

  getMaterialRegistry(): MaterialRegistry {
    return this.materialRegistry;
  }

  trackTexture(texture: Texture): void {
    this.trackedTextures.add(texture);
  }

  mountLoadedModel(documentObject: ModelObject, loadedRoot: Object3D): void {
    if (this.disposed) {
      return;
    }
    const placeholder = this.objects.get(documentObject.id);
    if (placeholder === undefined) {
      return;
    }
    loadedRoot.name = documentObject.name;
    loadedRoot.visible = documentObject.visible;
    loadedRoot.userData.motionforgeId = documentObject.id;
    delete loadedRoot.userData.motionforgeModelPending;
    applyTransformToObject3D(loadedRoot, documentObject.transform);
    applyModelMaterials(loadedRoot, documentObject, this.materialRegistry);
    const attachedChildren = [...placeholder.children];
    const parent = placeholder.parent;
    placeholder.removeFromParent();
    if (parent !== null) {
      parent.add(loadedRoot);
    } else {
      this.scene.add(loadedRoot);
    }
    for (const child of attachedChildren) {
      loadedRoot.add(child);
    }
    this.applyShadowFlagsToObject(loadedRoot);
    this.objects.set(documentObject.id, loadedRoot);
  }

  private requireObject(id: string): Object3D {
    const object = this.objects.get(id);
    if (object === undefined) {
      throw new Error(`Unknown object "${id}"`);
    }
    return object;
  }

  private requireLighting(): LightingManager {
    if (this.lightingManager === null) {
      throw new Error("Lighting manager is not available");
    }
    return this.lightingManager;
  }

  private removeMeshEntry(id: string): void {
    const object = this.objects.get(id);
    if (object === undefined) {
      return;
    }
    object.removeFromParent();
    if (object instanceof Mesh) {
      const materialId = readMeshMaterialId(object);
      if (materialId !== undefined) {
        this.materialRegistry.release(materialId);
      }
      this.resources.releaseMeshGeometry(object as RuntimeMesh);
    } else if (object.userData.motionforgeModelPending !== true) {
      object.traverse((node) => {
        if (node instanceof Mesh) {
          const materialId = readMeshMaterialId(node);
          if (materialId !== undefined) {
            this.materialRegistry.release(materialId);
          }
        }
      });
      disposeObject3DDeep(object);
    }
    this.objects.delete(id);
    const rootIndex = this.rootIds.indexOf(id);
    if (rootIndex >= 0) {
      this.rootIds.splice(rootIndex, 1);
    }
  }

  private attachToParent(
    objectId: string,
    parentId: string | null,
    object: Object3D,
  ): void {
    if (parentId === null) {
      this.scene.add(object);
      if (!this.rootIds.includes(objectId)) {
        this.rootIds.push(objectId);
      }
      return;
    }
    const parent = this.objects.get(parentId);
    if (parent === undefined) {
      throw new Error(
        `Parent object "${parentId}" not found for "${objectId}"`,
      );
    }
    parent.add(object);
  }
}
