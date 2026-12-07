import type {
  GroupObject,
  MeshObject,
  StandardMaterial,
  Transform,
} from "@motionforge/schema";
import {
  Color,
  Mesh,
  type BufferGeometry,
  type Material,
  type Object3D,
  type PerspectiveCamera,
  type Scene,
} from "three";
import type { CameraManager } from "./camera-manager.js";
import type { LightingManager } from "./lighting-manager.js";
import {
  assignMeshMaterial,
  MaterialRegistry,
  readMeshMaterialId,
} from "./material-registry.js";
import type { ObjectFactory } from "./object-factory.js";
import type { ResourceManager } from "./resource-manager.js";
import { applyTransformToObject3D } from "./transform.js";

type RuntimeMesh = Mesh<BufferGeometry, Material>;

export type SceneHandle = {
  scene: Scene;
  camera: PerspectiveCamera;
  getObject: (id: string) => Object3D | undefined;
  readonly objectMap: ReadonlyMap<string, Object3D>;
  applyTransform: (id: string, transform: Transform) => void;
  addObject: (documentObject: MeshObject) => void;
  removeObject: (id: string) => void;
  replaceObject: (documentObject: MeshObject) => void;
  reparentObject: (id: string, parentId: string | null) => void;
  setBackgroundColor: (hexColor: string) => void;
  setAspect: (aspect: number) => void;
  setObjectMaterial: (objectId: string, materialId: string) => void;
  updateMaterial: (materialId: string, material: StandardMaterial) => void;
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

  addObject(documentObject: MeshObject): void {
    if (this.disposed) {
      return;
    }
    if (this.objects.has(documentObject.id)) {
      throw new Error(`Object id "${documentObject.id}" already exists`);
    }
    const mesh = this.objectFactory.createMesh(
      documentObject,
      this.materialRegistry.acquire(documentObject.materialId),
    );
    mesh.userData.motionforgeMaterialId = documentObject.materialId;
    this.objects.set(documentObject.id, mesh);
    this.attachToParent(documentObject.id, documentObject.parentId, mesh);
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
    assignMeshMaterial(object as RuntimeMesh, this.materialRegistry, materialId);
  }

  updateMaterial(materialId: string, material: StandardMaterial): void {
    if (this.disposed) {
      return;
    }
    this.materialRegistry.updateMaterial(materialId, material);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    for (const object of this.objects.values()) {
      object.removeFromParent();
    }
    this.objects.clear();
    this.rootIds.length = 0;
    this.lightingManager?.dispose();
    this.materialRegistry.disposeAll();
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
      throw new Error(`Parent object "${parentId}" not found for "${objectId}"`);
    }
    parent.add(object);
  }
}