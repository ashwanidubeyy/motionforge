import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import {
  createSetBackgroundCommand,
  createSetCameraCommand,
  createSetGeometryCommand,
  createSetLightCommand,
  createSetMaterialAssignmentCommand,
  createSetMaterialFieldsCommand,
  createSetShadowsCommand,
  createSetToneMappingCommand,
  createSetTransformCommand,
} from "@motionforge/editor";
import type {
  MeshGeometry,
  PerspectiveCamera,
  SceneDocument,
  SceneLight,
  StandardMaterial,
  Transform,
} from "@motionforge/schema";
import { validateSceneDocument } from "@motionforge/schema";
import { hexColorsMatchDocument, normalizeHexColor } from "../inspector/hex-color";
import { meshGeometryEqual } from "../inspector/geometry-equal";
import { useSceneStore } from "../stores/scene-store";
import { commitTransform } from "./commit-transform";
import { ensureUniqueMaterialForMesh } from "./material-unique-for-mesh";
import { executeSceneCommand } from "./scene-command-executor";

function currentDocument(): SceneDocument {
  return useSceneStore.getState().document;
}

function validateGeometryOnDocument(
  document: SceneDocument,
  objectId: string,
  geometry: MeshGeometry,
): CoreResult<void> {
  const object = document.objects[objectId];
  if (object === undefined) {
    return coreErr([{ path: `objects.${objectId}`, message: "Unknown object id" }]);
  }
  if (object.type !== "mesh") {
    return coreErr([{ path: `objects.${objectId}`, message: "Groups have no geometry" }]);
  }
  const trial: SceneDocument = {
    ...document,
    objects: {
      ...document.objects,
      [objectId]: { ...object, geometry },
    },
  };
  const validated = validateSceneDocument(trial);
  if (!validated.ok) {
    return coreErr(validated.errors);
  }
  return coreOk(undefined);
}

export function commitInspectorTransform(
  objectId: string,
  transform: Transform,
): CoreResult<SceneDocument> {
  const document = currentDocument();
  const object = document.objects[objectId];
  if (object !== undefined && object.locked === true) {
    return coreOk(document);
  }
  const commitResult = commitTransform(document, objectId, transform);
  if (commitResult.kind === "no-change") {
    return coreOk(document);
  }
  if (commitResult.kind === "error") {
    return coreErr(commitResult.errors);
  }
  const draft = createSetTransformCommand(
    document,
    commitResult.objectId,
    commitResult.transform,
  );
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

export function commitInspectorGeometry(
  objectId: string,
  geometry: MeshGeometry,
): CoreResult<SceneDocument> {
  const document = currentDocument();
  const object = document.objects[objectId];
  if (object === undefined) {
    return coreErr([{ path: `objects.${objectId}`, message: "Unknown object id" }]);
  }
  if (object.type !== "mesh") {
    return coreErr([{ path: `objects.${objectId}`, message: "Groups have no geometry" }]);
  }
  if (meshGeometryEqual(object.geometry, geometry)) {
    return coreOk(document);
  }
  const valid = validateGeometryOnDocument(document, objectId, geometry);
  if (!valid.ok) {
    return valid;
  }
  const draft = createSetGeometryCommand(document, objectId, geometry);
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

function validateTrialDocument(trial: SceneDocument): CoreResult<void> {
  const validated = validateSceneDocument(trial);
  if (!validated.ok) {
    return coreErr(validated.errors);
  }
  return coreOk(undefined);
}

function materialsEqual(left: StandardMaterial, right: StandardMaterial): boolean {
  return (
    left.id === right.id &&
    left.name === right.name &&
    left.type === right.type &&
    left.color === right.color &&
    left.emissive === right.emissive &&
    left.emissiveIntensity === right.emissiveIntensity &&
    left.roughness === right.roughness &&
    left.metalness === right.metalness
  );
}

function lightsEqual(left: SceneLight, right: SceneLight): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function camerasEqual(
  left: PerspectiveCamera,
  right: PerspectiveCamera,
): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function commitInspectorMaterialAssignment(
  objectId: string,
  materialId: string,
): CoreResult<SceneDocument> {
  const document = currentDocument();
  const object = document.objects[objectId];
  if (object === undefined) {
    return coreErr([{ path: `objects.${objectId}`, message: "Unknown object id" }]);
  }
  if (object.type !== "mesh") {
    return coreErr([{ path: `objects.${objectId}`, message: "Groups have no material" }]);
  }
  if (object.materialId === materialId) {
    return coreOk(document);
  }
  const draft = createSetMaterialAssignmentCommand(document, objectId, materialId);
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

export function commitInspectorMaterialFields(
  objectId: string,
  material: StandardMaterial,
): CoreResult<SceneDocument> {
  const unique = ensureUniqueMaterialForMesh(objectId);
  if (!unique.ok) {
    return unique;
  }
  const materialId = unique.data;
  const document = currentDocument();
  const existing = document.materials[materialId];
  if (existing === undefined) {
    return coreErr([
      { path: `materials.${materialId}`, message: "Unknown material id" },
    ]);
  }
  const nextMaterial: StandardMaterial = { ...material, id: materialId };
  if (materialsEqual(existing, nextMaterial)) {
    return coreOk(document);
  }
  const trial: SceneDocument = {
    ...document,
    materials: { ...document.materials, [materialId]: nextMaterial },
  };
  const valid = validateTrialDocument(trial);
  if (!valid.ok) {
    return valid;
  }
  const draft = createSetMaterialFieldsCommand(document, nextMaterial);
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

export function commitInspectorLight(light: SceneLight): CoreResult<SceneDocument> {
  const document = currentDocument();
  const existing = document.lights[light.id];
  if (existing === undefined) {
    return coreErr([{ path: `lights.${light.id}`, message: "Unknown light id" }]);
  }
  if (lightsEqual(existing, light)) {
    return coreOk(document);
  }
  const trial: SceneDocument = {
    ...document,
    lights: { ...document.lights, [light.id]: light },
  };
  const valid = validateTrialDocument(trial);
  if (!valid.ok) {
    return valid;
  }
  const draft = createSetLightCommand(document, light);
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

export function commitInspectorCamera(
  camera: PerspectiveCamera,
  activeCameraId?: string,
): CoreResult<SceneDocument> {
  const document = currentDocument();
  const existing = document.cameras[camera.id];
  if (existing === undefined) {
    return coreErr([
      { path: `cameras.${camera.id}`, message: "Unknown camera id" },
    ]);
  }
  const nextActive = activeCameraId ?? document.activeCameraId;
  if (
    camerasEqual(existing, camera) &&
    document.activeCameraId === nextActive
  ) {
    return coreOk(document);
  }
  const trial: SceneDocument = {
    ...document,
    cameras: { ...document.cameras, [camera.id]: camera },
    activeCameraId: nextActive,
  };
  const valid = validateTrialDocument(trial);
  if (!valid.ok) {
    return valid;
  }
  const draft = createSetCameraCommand(document, camera, nextActive);
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

export function commitInspectorActiveCamera(
  cameraId: string,
): CoreResult<SceneDocument> {
  const document = currentDocument();
  if (document.activeCameraId === cameraId) {
    return coreOk(document);
  }
  const camera = document.cameras[cameraId];
  if (camera === undefined) {
    return coreErr([
      { path: `cameras.${cameraId}`, message: "Unknown camera id" },
    ]);
  }
  return commitInspectorCamera(camera, cameraId);
}

export function commitInspectorBackground(colorInput: string): CoreResult<SceneDocument> {
  const document = currentDocument();
  const color = normalizeHexColor(colorInput);
  if (color === null) {
    return coreErr([
      { path: "settings.backgroundColor", message: "Expected a #RRGGBB hex color" },
    ]);
  }
  if (hexColorsMatchDocument(color, document.settings.backgroundColor)) {
    return coreOk(document);
  }
  const draft = createSetBackgroundCommand(document, color);
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

export function commitInspectorShadows(enabled: boolean): CoreResult<SceneDocument> {
  const document = currentDocument();
  const current = document.settings.shadows?.enabled ?? true;
  if (current === enabled) {
    return coreOk(document);
  }
  const draft = createSetShadowsCommand(document, { enabled });
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

export function commitInspectorToneMappingExposure(
  exposure: number,
): CoreResult<SceneDocument> {
  const document = currentDocument();
  const draft = createSetToneMappingCommand(document, { exposure });
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}