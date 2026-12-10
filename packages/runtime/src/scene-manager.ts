import type { SceneDocument } from "@motionforge/schema";
import { Color, Scene, type Object3D } from "three";
import { validateSceneForBuild } from "./build-validation.js";
import { buildErr, buildOk, type BuildSceneResult } from "./build-results.js";
import { CameraManager } from "./camera-manager.js";
import { GeometryFactory } from "./geometry-factory.js";
import { LightingManager } from "./lighting-manager.js";
import { createMaterialRegistry } from "./material-factory.js";
import { ObjectFactory } from "./object-factory.js";
import { ResourceManager } from "./resource-manager.js";
import { RuntimeSceneHandle } from "./scene-handle.js";

export type BuildSceneOptions = {
  aspect?: number;
};

function hierarchyOrder(document: SceneDocument): string[] {
  const ordered: string[] = [];
  const visited = new Set<string>();

  const visit = (objectId: string): void => {
    if (visited.has(objectId)) {
      return;
    }
    const objectEntry = document.objects[objectId];
    if (objectEntry === undefined) {
      return;
    }
    if (objectEntry.parentId !== null) {
      visit(objectEntry.parentId);
    }
    visited.add(objectId);
    ordered.push(objectId);
  };

  for (const rootId of document.rootIds) {
    visit(rootId);
  }
  for (const objectId of Object.keys(document.objects)) {
    visit(objectId);
  }
  return ordered;
}

export function buildScene(
  document: SceneDocument,
  options?: BuildSceneOptions,
): BuildSceneResult {
  const validationErrors = validateSceneForBuild(document);
  if (validationErrors.length > 0) {
    return buildErr(validationErrors);
  }

  const aspect = options?.aspect ?? 16 / 9;
  const resources = new ResourceManager();
  const geometryFactory = new GeometryFactory(resources);
  const materialRegistry = createMaterialRegistry(document);
  const objectFactory = new ObjectFactory(geometryFactory);

  const scene = new Scene();
  scene.background = new Color(document.settings.backgroundColor);

  const cameraData = document.cameras[document.activeCameraId];
  if (cameraData === undefined) {
    return buildErr([
      {
        path: "activeCameraId",
        message: `Unknown camera "${document.activeCameraId}"`,
      },
    ]);
  }

  const cameraManager = new CameraManager(cameraData, aspect);
  const lightingManager = new LightingManager();
  lightingManager.addLights(scene, document.lights);

  const handle = new RuntimeSceneHandle(
    scene,
    cameraManager,
    objectFactory,
    materialRegistry,
    resources,
    [...document.rootIds],
    lightingManager,
  );

  handle.initializeShadowSettings(document);

  const order = hierarchyOrder(document);
  const builtObjects = new Map<string, Object3D>();

  for (const objectId of order) {
    const documentObject = document.objects[objectId];
    if (documentObject === undefined) {
      continue;
    }
    if (documentObject.type === "mesh") {
      builtObjects.set(
        objectId,
        objectFactory.createMesh(
          documentObject,
          materialRegistry.acquire(documentObject.materialId),
        ),
      );
      continue;
    }
    if (documentObject.type === "group") {
      builtObjects.set(objectId, objectFactory.createGroup(documentObject));
      continue;
    }
    if (documentObject.type === "model") {
      builtObjects.set(
        objectId,
        objectFactory.createModelPlaceholder(documentObject),
      );
    }
  }

  for (const objectId of order) {
    const documentObject = document.objects[objectId];
    const object3d = builtObjects.get(objectId);
    if (documentObject === undefined || object3d === undefined) {
      continue;
    }
    if (documentObject.type === "mesh") {
      handle.linkMesh(documentObject, object3d);
      continue;
    }
    if (documentObject.type === "group") {
      handle.linkGroup(documentObject, object3d);
      continue;
    }
    if (documentObject.type === "model") {
      handle.linkModel(documentObject, object3d);
    }
  }

  return buildOk(handle);
}