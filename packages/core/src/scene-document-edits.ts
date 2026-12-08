import {
  validateSceneDocument,
  type MeshObject,
  type SceneDocument,
  type Transform,
  type Vec3,
} from "@motionforge/schema";
import { coreErr, coreOk, type CoreResult } from "./results.js";
import {
  createPrimitiveObject,
  type FactoryDeps,
  type PrimitiveKind,
} from "./scene-factory.js";

function cloneDocument(document: SceneDocument): SceneDocument {
  return structuredClone(document);
}

function touchMetadata(document: SceneDocument): SceneDocument {
  return {
    ...document,
    metadata: {
      ...document.metadata,
      updatedAt: new Date().toISOString(),
    },
  };
}

function validate(document: SceneDocument): CoreResult<SceneDocument> {
  const result = validateSceneDocument(document);
  if (!result.ok) {
    return coreErr(
      result.errors.map((issue) => ({
        path: issue.path,
        message: issue.message,
      })),
    );
  }
  return coreOk(result.data);
}

function descendantIds(document: SceneDocument, rootId: string): string[] {
  const ids: string[] = [];
  const queue = [rootId];
  while (queue.length > 0) {
    const id = queue.pop();
    if (id === undefined) {
      continue;
    }
    ids.push(id);
    for (const [objectId, object] of Object.entries(document.objects)) {
      if (object.parentId === id) {
        queue.push(objectId);
      }
    }
  }
  return ids;
}

export function addObjectToScene(
  document: SceneDocument,
  object: MeshObject,
): CoreResult<SceneDocument> {
  const next = touchMetadata(cloneDocument(document));
  if (next.objects[object.id] !== undefined) {
    return coreErr([
      { path: `objects.${object.id}`, message: "Object id already exists" },
    ]);
  }
  if (object.parentId !== null && next.objects[object.parentId] === undefined) {
    return coreErr([
      {
        path: `objects.${object.id}.parentId`,
        message: `Unknown parent "${object.parentId}"`,
      },
    ]);
  }
  next.objects[object.id] = object;
  if (object.parentId === null && !next.rootIds.includes(object.id)) {
    next.rootIds = [...next.rootIds, object.id];
  }
  return validate(next);
}

export function removeObjectFromScene(
  document: SceneDocument,
  objectId: string,
): CoreResult<SceneDocument> {
  if (document.objects[objectId] === undefined) {
    return coreErr([
      { path: `objects.${objectId}`, message: "Unknown object id" },
    ]);
  }
  const next = touchMetadata(cloneDocument(document));
  const idsToRemove = new Set(descendantIds(next, objectId));
  for (const id of idsToRemove) {
    delete next.objects[id];
    next.rootIds = next.rootIds.filter((rootId) => rootId !== id);
  }
  return validate(next);
}

export function setObjectTransform(
  document: SceneDocument,
  objectId: string,
  transform: Transform,
): CoreResult<SceneDocument> {
  const existing = document.objects[objectId];
  if (existing === undefined) {
    return coreErr([
      { path: `objects.${objectId}`, message: "Unknown object id" },
    ]);
  }
  const next = touchMetadata(cloneDocument(document));
  next.objects[objectId] = {
    ...existing,
    transform: { ...transform },
  };
  return validate(next);
}

export function setObjectVisible(
  document: SceneDocument,
  objectId: string,
  visible: boolean,
): CoreResult<SceneDocument> {
  if (document.objects[objectId] === undefined) {
    return coreErr([
      { path: `objects.${objectId}`, message: "Unknown object id" },
    ]);
  }
  const next = touchMetadata(cloneDocument(document));
  const existing = next.objects[objectId];
  if (existing === undefined) {
    return coreErr([
      { path: `objects.${objectId}`, message: "Unknown object id" },
    ]);
  }
  next.objects[objectId] = { ...existing, visible };
  return validate(next);
}

export function renameObject(
  document: SceneDocument,
  objectId: string,
  name: string,
): CoreResult<SceneDocument> {
  if (document.objects[objectId] === undefined) {
    return coreErr([
      { path: `objects.${objectId}`, message: "Unknown object id" },
    ]);
  }
  const next = touchMetadata(cloneDocument(document));
  const existing = next.objects[objectId];
  if (existing === undefined) {
    return coreErr([
      { path: `objects.${objectId}`, message: "Unknown object id" },
    ]);
  }
  next.objects[objectId] = { ...existing, name };
  return validate(next);
}

export function setMaterialColor(
  document: SceneDocument,
  materialId: string,
  color: string,
): CoreResult<SceneDocument> {
  const existing = document.materials[materialId];
  if (existing === undefined) {
    return coreErr([
      { path: `materials.${materialId}`, message: "Unknown material id" },
    ]);
  }
  const next = touchMetadata(cloneDocument(document));
  const material = next.materials[materialId];
  if (material === undefined) {
    return coreErr([
      { path: `materials.${materialId}`, message: "Unknown material id" },
    ]);
  }
  next.materials[materialId] = { ...material, color };
  return validate(next);
}

export function setLightIntensity(
  document: SceneDocument,
  lightId: string,
  intensity: number,
): CoreResult<SceneDocument> {
  const existing = document.lights[lightId];
  if (existing === undefined) {
    return coreErr([
      { path: `lights.${lightId}`, message: "Unknown light id" },
    ]);
  }
  const next = touchMetadata(cloneDocument(document));
  const light = next.lights[lightId];
  if (light === undefined) {
    return coreErr([
      { path: `lights.${lightId}`, message: "Unknown light id" },
    ]);
  }
  next.lights[lightId] = { ...light, intensity };
  return validate(next);
}

export function moveLight(
  document: SceneDocument,
  lightId: string,
  position: Vec3,
): CoreResult<SceneDocument> {
  const existing = document.lights[lightId];
  if (existing === undefined) {
    return coreErr([
      { path: `lights.${lightId}`, message: "Unknown light id" },
    ]);
  }
  if (existing.type === "ambient") {
    return coreErr([
      {
        path: `lights.${lightId}.position`,
        message: "Ambient lights have no position",
      },
    ]);
  }
  const next = touchMetadata(cloneDocument(document));
  const light = next.lights[lightId];
  if (light === undefined || light.type === "ambient") {
    return coreErr([
      { path: `lights.${lightId}`, message: "Unknown light id" },
    ]);
  }
  next.lights[lightId] = {
    ...light,
    position: { x: position.x, y: position.y, z: position.z },
  };
  return validate(next);
}

export function setCameraFov(
  document: SceneDocument,
  cameraId: string,
  fov: number,
): CoreResult<SceneDocument> {
  const existing = document.cameras[cameraId];
  if (existing === undefined) {
    return coreErr([
      { path: `cameras.${cameraId}`, message: "Unknown camera id" },
    ]);
  }
  const next = touchMetadata(cloneDocument(document));
  const camera = next.cameras[cameraId];
  if (camera === undefined) {
    return coreErr([
      { path: `cameras.${cameraId}`, message: "Unknown camera id" },
    ]);
  }
  next.cameras[cameraId] = { ...camera, fov };
  return validate(next);
}

export function setActiveCamera(
  document: SceneDocument,
  cameraId: string,
): CoreResult<SceneDocument> {
  if (document.cameras[cameraId] === undefined) {
    return coreErr([
      { path: `cameras.${cameraId}`, message: "Unknown camera id" },
    ]);
  }
  const next = touchMetadata(cloneDocument(document));
  next.activeCameraId = cameraId;
  return validate(next);
}

export function setSceneBackgroundColor(
  document: SceneDocument,
  backgroundColor: string,
): CoreResult<SceneDocument> {
  const next = touchMetadata(cloneDocument(document));
  next.settings = { ...next.settings, backgroundColor };
  return validate(next);
}

export type AddPrimitiveToSceneOptions = {
  deps?: FactoryDeps;
  parentId?: string | null;
  name?: string;
};

export function addPrimitiveToScene(
  document: SceneDocument,
  kind: PrimitiveKind,
  options?: AddPrimitiveToSceneOptions,
): CoreResult<SceneDocument> {
  const primitive = createPrimitiveObject(
    kind,
    {
      name: options?.name ?? kind,
      parentId: options?.parentId ?? null,
    },
    options?.deps,
  );
  return addObjectToScene(document, primitive);
}
