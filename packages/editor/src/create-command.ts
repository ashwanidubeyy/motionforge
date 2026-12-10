import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import {
  findAssetManifestEntry,
  type AssetManifestEntry,
} from "@motionforge/schema";
import type {
  EnvironmentSettings,
  GroupObject,
  MeshGeometry,
  PerspectiveCamera,
  SceneDocument,
  SceneLight,
  SceneObject,
  ShadowSettings,
  StandardMaterial,
  ToneMappingSettings,
  Transform,
  Vec3,
} from "@motionforge/schema";
import {
  animationIdTaken,
  collectRemovedTracksForObjectIds,
} from "./animation-entity.js";
import type { CommandDraft, GroupMemberParent } from "./command-types.js";

function fail(path: string, message: string): CoreResult<CommandDraft> {
  return coreErr([{ path, message }]);
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function entityTaken(document: SceneDocument, id: string): boolean {
  return (
    id in document.objects ||
    id in document.lights ||
    id in document.cameras ||
    id in document.materials ||
    animationIdTaken(document, id)
  );
}

function descendantIds(document: SceneDocument, rootId: string): string[] {
  const ids: string[] = [];
  const queue = [rootId];
  while (queue.length > 0) {
    const id = queue.shift();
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

function parentChainHits(
  document: SceneDocument,
  startId: string | null,
  banned: Set<string>,
): boolean {
  let current = startId;
  const seen = new Set<string>();
  while (current !== null) {
    if (banned.has(current)) {
      return true;
    }
    if (seen.has(current)) {
      return true;
    }
    seen.add(current);
    const object = document.objects[current];
    if (object === undefined) {
      return false;
    }
    current = object.parentId;
  }
  return false;
}

export function createAddObjectCommand(
  document: SceneDocument,
  object: SceneObject,
): CoreResult<CommandDraft> {
  if (entityTaken(document, object.id)) {
    return fail(`objects.${object.id}`, "Id already exists");
  }
  if (
    object.parentId !== null &&
    document.objects[object.parentId] === undefined
  ) {
    return fail(
      `objects.${object.id}.parentId`,
      `Unknown parent "${object.parentId}"`,
    );
  }
  const rootIdsBefore = [...document.rootIds];
  const rootIdsAfter =
    object.parentId === null ? [...rootIdsBefore, object.id] : rootIdsBefore;
  return coreOk({
    type: "addObject",
    entity: "object",
    object: clone(object),
    rootIdsBefore,
    rootIdsAfter,
  });
}

export function createAddLightCommand(
  document: SceneDocument,
  light: SceneLight,
): CoreResult<CommandDraft> {
  if (entityTaken(document, light.id)) {
    return fail(`lights.${light.id}`, "Id already exists");
  }
  return coreOk({
    type: "addObject",
    entity: "light",
    light: clone(light),
  });
}

export function createAddCameraCommand(
  document: SceneDocument,
  camera: PerspectiveCamera,
): CoreResult<CommandDraft> {
  if (entityTaken(document, camera.id)) {
    return fail(`cameras.${camera.id}`, "Id already exists");
  }
  return coreOk({
    type: "addObject",
    entity: "camera",
    camera: clone(camera),
  });
}

export function createDeleteCommand(
  document: SceneDocument,
  id: string,
): CoreResult<CommandDraft> {
  if (document.objects[id] !== undefined) {
    const ids = descendantIds(document, id);
    const objects = ids.flatMap((objectId) => {
      const object = document.objects[objectId];
      return object === undefined ? [] : [clone(object)];
    });
    const removed = new Set(ids);
    const removedAnimationTracks = collectRemovedTracksForObjectIds(
      document,
      removed,
    );
    return coreOk({
      type: "deleteObject",
      entity: "object",
      objects,
      rootIdsBefore: [...document.rootIds],
      rootIdsAfter: document.rootIds.filter((rootId) => !removed.has(rootId)),
      removedAnimationTracks,
    });
  }
  const light = document.lights[id];
  if (light !== undefined) {
    return coreOk({
      type: "deleteObject",
      entity: "light",
      light: clone(light),
    });
  }
  const camera = document.cameras[id];
  if (camera === undefined) {
    return fail(id, "Unknown id");
  }
  const remaining = Object.keys(document.cameras)
    .filter((cameraId) => cameraId !== id)
    .sort();
  const nextActive = remaining[0];
  if (nextActive === undefined) {
    return fail(`cameras.${id}`, "Cannot delete the last camera");
  }
  return coreOk({
    type: "deleteObject",
    entity: "camera",
    camera: clone(camera),
    activeCameraIdBefore: document.activeCameraId,
    activeCameraIdAfter:
      document.activeCameraId === id ? nextActive : document.activeCameraId,
  });
}

export function createSetTransformCommand(
  document: SceneDocument,
  objectId: string,
  after: Transform,
): CoreResult<CommandDraft> {
  const object = document.objects[objectId];
  if (object === undefined) {
    return fail(`objects.${objectId}`, "Unknown object id");
  }
  return coreOk({
    type: "setTransform",
    objectId,
    before: clone(object.transform),
    after: clone(after),
  });
}

export function createRenameCommand(
  document: SceneDocument,
  id: string,
  name: string,
): CoreResult<CommandDraft> {
  const object = document.objects[id];
  if (object !== undefined) {
    return coreOk({
      type: "rename",
      objectId: id,
      before: object.name,
      after: name,
    });
  }
  if (document.lights[id] !== undefined) {
    return fail(`lights.${id}`, "Lights have no name field");
  }
  if (document.cameras[id] !== undefined) {
    return fail(`cameras.${id}`, "Cameras have no name field");
  }
  return fail(id, "Unknown id");
}

export function createGroupObjectsCommand(
  document: SceneDocument,
  group: GroupObject,
  memberIds: string[],
): CoreResult<CommandDraft> {
  if (memberIds.length === 0) {
    return fail("groupObjects", "Group requires at least one object");
  }
  if (new Set(memberIds).size !== memberIds.length) {
    return fail("groupObjects", "Duplicate member id");
  }
  if (entityTaken(document, group.id) || memberIds.includes(group.id)) {
    return fail(`objects.${group.id}`, "Id already exists");
  }
  const memberSet = new Set(memberIds);
  if (group.parentId !== null) {
    if (document.objects[group.parentId] === undefined) {
      return fail(
        `objects.${group.id}.parentId`,
        `Unknown parent "${group.parentId}"`,
      );
    }
    if (parentChainHits(document, group.parentId, memberSet)) {
      return fail(`objects.${group.id}.parentId`, "Group parent is a member");
    }
  }
  const members: GroupMemberParent[] = [];
  for (const memberId of memberIds) {
    const member = document.objects[memberId];
    if (member === undefined) {
      return fail(`objects.${memberId}`, "Unknown object id");
    }
    members.push({ id: memberId, parentIdBefore: member.parentId });
  }
  const leaving = new Set(
    members
      .filter((member) => member.parentIdBefore === null)
      .map((member) => member.id),
  );
  const rootIdsBefore = [...document.rootIds];
  const rootIdsAfter = rootIdsBefore.filter((rootId) => !leaving.has(rootId));
  if (group.parentId === null) {
    rootIdsAfter.push(group.id);
  }
  return coreOk({
    type: "groupObjects",
    group: clone(group),
    members,
    rootIdsBefore,
    rootIdsAfter,
  });
}

export function createSetMaterialAssignmentCommand(
  document: SceneDocument,
  objectId: string,
  materialId: string,
): CoreResult<CommandDraft> {
  const object = document.objects[objectId];
  if (object === undefined) {
    return fail(`objects.${objectId}`, "Unknown object id");
  }
  if (object.type !== "mesh") {
    return fail(`objects.${objectId}`, "Groups have no material");
  }
  if (document.materials[materialId] === undefined) {
    return fail(`materials.${materialId}`, "Unknown material id");
  }
  return coreOk({
    type: "setMaterial",
    kind: "assign",
    objectId,
    before: object.materialId,
    after: materialId,
  });
}

export function createAddMaterialAndAssignCommand(
  document: SceneDocument,
  objectId: string,
  material: StandardMaterial,
): CoreResult<CommandDraft> {
  const object = document.objects[objectId];
  if (object === undefined) {
    return fail(`objects.${objectId}`, "Unknown object id");
  }
  if (object.type !== "mesh") {
    return fail(`objects.${objectId}`, "Groups have no material");
  }
  if (document.materials[material.id] !== undefined) {
    return fail(`materials.${material.id}`, "Material id already exists");
  }
  if (material.id.length === 0) {
    return fail("materials.id", "Material id cannot be empty");
  }
  return coreOk({
    type: "addMaterialAndAssign",
    objectId,
    beforeMaterialId: object.materialId,
    material: clone(material),
  });
}

export function createSetMaterialFieldsCommand(
  document: SceneDocument,
  after: StandardMaterial,
): CoreResult<CommandDraft> {
  const before = document.materials[after.id];
  if (before === undefined) {
    return fail(`materials.${after.id}`, "Unknown material id");
  }
  if (after.id !== before.id) {
    return fail(`materials.${after.id}.id`, "Material id cannot change");
  }
  return coreOk({
    type: "setMaterial",
    kind: "fields",
    materialId: after.id,
    before: clone(before),
    after: clone(after),
  });
}

export function createSetCameraCommand(
  document: SceneDocument,
  after: PerspectiveCamera,
  activeCameraId?: string,
): CoreResult<CommandDraft> {
  const before = document.cameras[after.id];
  if (before === undefined) {
    return fail(`cameras.${after.id}`, "Unknown camera id");
  }
  const nextActive = activeCameraId ?? document.activeCameraId;
  if (document.cameras[nextActive] === undefined && nextActive !== after.id) {
    return fail("activeCameraId", `Unknown camera "${nextActive}"`);
  }
  return coreOk({
    type: "setCamera",
    cameraId: after.id,
    before: clone(before),
    after: clone(after),
    activeCameraIdBefore: document.activeCameraId,
    activeCameraIdAfter: nextActive,
  });
}

export function createSetParentCommand(
  document: SceneDocument,
  objectId: string,
  parentId: string | null,
): CoreResult<CommandDraft> {
  const object = document.objects[objectId];
  if (object === undefined) {
    return fail(`objects.${objectId}`, "Unknown object id");
  }
  if (parentId === objectId) {
    return fail(`objects.${objectId}.parentId`, "Object cannot parent itself");
  }
  if (parentId !== null && document.objects[parentId] === undefined) {
    return fail(`objects.${objectId}.parentId`, `Unknown parent "${parentId}"`);
  }
  if (
    parentId !== null &&
    parentChainHits(document, parentId, new Set([objectId]))
  ) {
    return fail(
      `objects.${objectId}.parentId`,
      "Parent chain contains a cycle",
    );
  }
  const rootIdsBefore = [...document.rootIds];
  let rootIdsAfter = rootIdsBefore;
  if (object.parentId === null && parentId !== null) {
    rootIdsAfter = rootIdsBefore.filter((rootId) => rootId !== objectId);
  } else if (
    object.parentId !== null &&
    parentId === null &&
    !rootIdsBefore.includes(objectId)
  ) {
    rootIdsAfter = [...rootIdsBefore, objectId];
  }
  return coreOk({
    type: "setParent",
    objectId,
    parentIdBefore: object.parentId,
    parentIdAfter: parentId,
    rootIdsBefore,
    rootIdsAfter,
  });
}

export function createSetVisibleCommand(
  document: SceneDocument,
  objectId: string,
  visible: boolean,
): CoreResult<CommandDraft> {
  const object = document.objects[objectId];
  if (object === undefined) {
    return fail(`objects.${objectId}`, "Unknown object id");
  }
  return coreOk({
    type: "setVisible",
    objectId,
    before: object.visible,
    after: visible,
  });
}

export function createSetLockedCommand(
  document: SceneDocument,
  objectId: string,
  locked: boolean,
): CoreResult<CommandDraft> {
  const object = document.objects[objectId];
  if (object === undefined) {
    return fail(`objects.${objectId}`, "Unknown object id");
  }
  return coreOk({
    type: "setLocked",
    objectId,
    before: object.locked === true,
    after: locked,
  });
}

function readPivotOffset(object: SceneObject): Vec3 | null {
  if (object.pivotOffset === undefined) {
    return null;
  }
  return {
    x: object.pivotOffset.x,
    y: object.pivotOffset.y,
    z: object.pivotOffset.z,
  };
}

function normalizePivotOffset(
  offset: Vec3 | null,
): Vec3 | null {
  if (offset === null) {
    return null;
  }
  if (offset.x === 0 && offset.y === 0 && offset.z === 0) {
    return null;
  }
  return {
    x: offset.x,
    y: offset.y,
    z: offset.z,
  };
}

export function createSetPivotOffsetCommand(
  document: SceneDocument,
  objectId: string,
  after: Vec3 | null,
): CoreResult<CommandDraft> {
  const object = document.objects[objectId];
  if (object === undefined) {
    return fail(`objects.${objectId}`, "Unknown object id");
  }
  const normalizedAfter = normalizePivotOffset(after);
  const before = readPivotOffset(object);
  if (
    before !== null &&
    normalizedAfter !== null &&
    before.x === normalizedAfter.x &&
    before.y === normalizedAfter.y &&
    before.z === normalizedAfter.z
  ) {
    return fail(`objects.${objectId}.pivotOffset`, "Pivot unchanged");
  }
  if (before === null && normalizedAfter === null) {
    return fail(`objects.${objectId}.pivotOffset`, "Pivot unchanged");
  }
  return coreOk({
    type: "setPivotOffset",
    objectId,
    before: before === null ? null : clone(before),
    after: normalizedAfter === null ? null : clone(normalizedAfter),
  });
}

export function createSetGeometryCommand(
  document: SceneDocument,
  objectId: string,
  after: MeshGeometry,
): CoreResult<CommandDraft> {
  const object = document.objects[objectId];
  if (object === undefined) {
    return fail(`objects.${objectId}`, "Unknown object id");
  }
  if (object.type !== "mesh") {
    return fail(`objects.${objectId}`, "Groups have no geometry");
  }
  return coreOk({
    type: "setGeometry",
    objectId,
    before: clone(object.geometry),
    after: clone(after),
  });
}

export function createSetLightCommand(
  document: SceneDocument,
  after: SceneLight,
): CoreResult<CommandDraft> {
  const before = document.lights[after.id];
  if (before === undefined) {
    return fail(`lights.${after.id}`, "Unknown light id");
  }
  return coreOk({
    type: "setLight",
    lightId: after.id,
    before: clone(before),
    after: clone(after),
  });
}

export function createSetBackgroundCommand(
  document: SceneDocument,
  color: string,
): CoreResult<CommandDraft> {
  return coreOk({
    type: "setBackground",
    before: document.settings.backgroundColor,
    after: color,
  });
}

function readShadowSettings(document: SceneDocument): ShadowSettings {
  return document.settings.shadows ?? { enabled: true };
}

function readToneMappingSettings(document: SceneDocument): ToneMappingSettings {
  return document.settings.toneMapping ?? { exposure: 1 };
}

export function createSetShadowsCommand(
  document: SceneDocument,
  after: ShadowSettings,
): CoreResult<CommandDraft> {
  const before = readShadowSettings(document);
  if (before.enabled === after.enabled) {
    return fail("settings.shadows", "Shadow setting unchanged");
  }
  return coreOk({
    type: "setShadows",
    before: clone(before),
    after: clone(after),
  });
}

export function createSetToneMappingCommand(
  document: SceneDocument,
  after: ToneMappingSettings,
): CoreResult<CommandDraft> {
  const before = readToneMappingSettings(document);
  if (before.exposure === after.exposure) {
    return fail("settings.toneMapping.exposure", "Exposure unchanged");
  }
  return coreOk({
    type: "setToneMapping",
    before: clone(before),
    after: clone(after),
  });
}

export function createSetEnvironmentCommand(
  document: SceneDocument,
  after: EnvironmentSettings | undefined,
): CoreResult<CommandDraft> {
  const before = document.settings.environment;
  return coreOk({
    type: "setEnvironment",
    before: before === undefined ? undefined : clone(before),
    after: after === undefined ? undefined : clone(after),
  });
}

export function createSetSceneNameCommand(
  document: SceneDocument,
  name: string,
): CoreResult<CommandDraft> {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return fail("metadata.name", "Scene name cannot be empty");
  }
  if (trimmed === document.metadata.name) {
    return fail("metadata.name", "Scene name unchanged");
  }
  return coreOk({
    type: "setSceneName",
    before: document.metadata.name,
    after: trimmed,
  });
}

export function createUpsertAssetManifestEntryCommand(
  document: SceneDocument,
  entry: AssetManifestEntry,
): CoreResult<CommandDraft> {
  if (entry.id.length === 0) {
    return fail("assetManifest.id", "Asset id cannot be empty");
  }
  if (entry.uri.length === 0) {
    return fail(`assetManifest.${entry.id}.uri`, "Asset uri cannot be empty");
  }
  const existing = findAssetManifestEntry(document.assetManifest, entry.id);
  return coreOk({
    type: "upsertAssetManifestEntry",
    before: existing === undefined ? null : clone(existing),
    after: clone(entry),
  });
}

export function createRemoveAssetManifestEntryCommand(
  document: SceneDocument,
  assetId: string,
): CoreResult<CommandDraft> {
  const existing = findAssetManifestEntry(document.assetManifest, assetId);
  if (existing === undefined) {
    return fail(`assetManifest.${assetId}`, "Unknown asset id");
  }
  return coreOk({
    type: "removeAssetManifestEntry",
    entry: clone(existing),
  });
}
