import type { SceneDocument } from "@motionforge/schema";
import { Color, Scene } from "three";
import { validateSceneForBuild } from "./build-validation.js";
import { buildErr, buildOk, type BuildSceneResult } from "./build-results.js";
import { CameraManager } from "./camera-manager.js";
import { GeometryFactory } from "./geometry-factory.js";
import { LightingManager } from "./lighting-manager.js";
import { MaterialFactory } from "./material-factory.js";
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
  const materialFactory = new MaterialFactory(resources);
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
    materialFactory,
    resources,
    [...document.rootIds],
  );

  const order = hierarchyOrder(document);
  const meshes = new Map<string, ReturnType<ObjectFactory["createMesh"]>>();

  for (const objectId of order) {
    const documentObject = document.objects[objectId];
    if (documentObject === undefined) {
      continue;
    }
    const mesh = objectFactory.createMesh(
      documentObject,
      materialFactory.defaultMeshMaterial,
    );
    meshes.set(objectId, mesh);
  }

  for (const objectId of order) {
    const documentObject = document.objects[objectId];
    const mesh = meshes.get(objectId);
    if (documentObject === undefined || mesh === undefined) {
      continue;
    }
    handle.linkMesh(documentObject, mesh);
  }

  return buildOk(handle);
}