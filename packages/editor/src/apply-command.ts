import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import {
  validateSceneDocument,
  type AssetManifestEntry,
  type MeshGeometry,
  type PerspectiveCamera,
  type SceneDocument,
  type SceneLight,
  type SceneObject,
  type StandardMaterial,
  type Transform,
  type Vec3,
} from "@motionforge/schema";
import { applyAnimationCommand } from "./animation-apply-command.js";
import { applyM4Command } from "./m4-apply-command.js";
import { removeTracksFromDocument, restoreTracksOnDocument } from "./animation-entity.js";
import type {
  AddMaterialAndAssignCommand,
  EditorCommand,
} from "./command-types.js";

export type ApplyDirection = "do" | "undo";

function issue<T>(path: string, message: string): CoreResult<T> {
  return coreErr([{ path, message }]);
}

function commit(document: SceneDocument): CoreResult<SceneDocument> {
  const validated = validateSceneDocument(document);
  if (!validated.ok) {
    return coreErr(
      validated.errors.map((error) => ({
        path: error.path,
        message: error.message,
      })),
    );
  }
  return coreOk(validated.data);
}

function withUpdatedAt(
  document: SceneDocument,
  updatedAt: string,
): SceneDocument {
  return {
    ...document,
    metadata: {
      ...document.metadata,
      updatedAt,
    },
  };
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function requireObject(
  document: SceneDocument,
  objectId: string,
): CoreResult<SceneObject> {
  const object = document.objects[objectId];
  if (object === undefined) {
    return issue(`objects.${objectId}`, "Unknown object id");
  }
  return coreOk(object);
}

export function applyCommand(
  document: SceneDocument,
  command: EditorCommand,
  direction: ApplyDirection,
): CoreResult<SceneDocument> {
  const updatedAt =
    direction === "do" ? command.updatedAt.after : command.updatedAt.before;
  const next = withUpdatedAt(clone(document), updatedAt);
  const written = writeCommand(next, command, direction);
  if (!written.ok) {
    return written;
  }
  return commit(written.data);
}

function writeCommand(
  document: SceneDocument,
  command: EditorCommand,
  direction: ApplyDirection,
): CoreResult<SceneDocument> {
  const animationWritten = applyAnimationCommand(document, command, direction);
  if (animationWritten !== null) {
    return animationWritten;
  }

  if (
    command.type === "addInteraction" ||
    command.type === "updateInteraction" ||
    command.type === "deleteInteraction" ||
    command.type === "setInteractionEnabled" ||
    command.type === "setRigidBody" ||
    command.type === "setPhysics" ||
    command.type === "upsertParticleSystem" ||
    command.type === "deleteParticleSystem" ||
    command.type === "setBloom"
  ) {
    return coreOk(applyM4Command(document, command, direction));
  }

  switch (command.type) {
    case "addObject":
      return direction === "do"
        ? insertAdded(document, command)
        : removeAdded(document, command);
    case "deleteObject":
      return direction === "do"
        ? removeDeleted(document, command)
        : restoreDeleted(document, command);
    case "setTransform":
      return writeTransform(
        document,
        command.objectId,
        direction === "do" ? command.after : command.before,
      );
    case "rename":
      return writeName(
        document,
        command.objectId,
        direction === "do" ? command.after : command.before,
      );
    case "groupObjects":
      return direction === "do"
        ? applyGroup(document, command)
        : undoGroup(document, command);
    case "ungroupObjects":
      return direction === "do"
        ? applyUngroup(document, command)
        : undoUngroup(document, command);
    case "duplicateObjects":
      return direction === "do"
        ? applyDuplicate(document, command)
        : undoDuplicate(document, command);
    case "setMaterial":
      return command.kind === "assign"
        ? writeMaterialAssignment(
            document,
            command.objectId,
            direction === "do" ? command.after : command.before,
          )
        : writeMaterialFields(
            document,
            command.materialId,
            direction === "do" ? command.after : command.before,
          );
    case "addMaterialAndAssign":
      return direction === "do"
        ? writeAddMaterialAndAssign(document, command)
        : undoAddMaterialAndAssign(document, command);
    case "upsertAssetManifestEntry":
      return direction === "do"
        ? writeUpsertAssetManifestEntry(document, command.after)
        : writeRestoreAssetManifestEntry(document, command.before, command.after);
    case "removeAssetManifestEntry":
      return direction === "do"
        ? writeRemoveAssetManifestEntry(document, command.entry.id)
        : writeUpsertAssetManifestEntry(document, command.entry);
    case "setCamera":
      return writeCamera(
        document,
        command.cameraId,
        direction === "do" ? command.after : command.before,
        direction === "do"
          ? command.activeCameraIdAfter
          : command.activeCameraIdBefore,
      );
    case "setParent":
      return writeParent(
        document,
        command.objectId,
        direction === "do" ? command.parentIdAfter : command.parentIdBefore,
        direction === "do" ? command.rootIdsAfter : command.rootIdsBefore,
      );
    case "setVisible":
      return writeVisible(
        document,
        command.objectId,
        direction === "do" ? command.after : command.before,
      );
    case "setLocked":
      return writeLocked(
        document,
        command.objectId,
        direction === "do" ? command.after : command.before,
      );
    case "applyObjectTransforms":
      return applyObjectTransforms(document, command, direction);
    case "setPivotOffset":
      return writePivotOffset(
        document,
        command.objectId,
        direction === "do" ? command.after : command.before,
      );
    case "addCollection":
      return applyAddCollection(document, command, direction);
    case "renameCollection":
      return writeCollectionName(
        document,
        command.collectionId,
        direction === "do" ? command.after : command.before,
      );
    case "deleteCollection":
      return applyDeleteCollection(document, command, direction);
    case "setObjectCollection":
      return writeObjectCollection(
        document,
        command.objectId,
        direction === "do" ? command.after : command.before,
      );
    case "setGeometry":
      return writeGeometry(
        document,
        command.objectId,
        direction === "do" ? command.after : command.before,
      );
    case "setLight":
      return writeLight(
        document,
        command.lightId,
        direction === "do" ? command.after : command.before,
      );
    case "setBackground":
      document.settings = {
        ...document.settings,
        backgroundColor: direction === "do" ? command.after : command.before,
      };
      return coreOk(document);
    case "setShadows": {
      const shadows =
        direction === "do" ? command.after : command.before;
      document.settings = { ...document.settings, shadows };
      return coreOk(document);
    }
    case "setToneMapping": {
      const toneMapping =
        direction === "do" ? command.after : command.before;
      document.settings = { ...document.settings, toneMapping };
      return coreOk(document);
    }
    case "setEnvironment": {
      const environment =
        direction === "do" ? command.after : command.before;
      document.settings = { ...document.settings, environment };
      return coreOk(document);
    }
    case "setSceneName":
      document.metadata = {
        ...document.metadata,
        name: direction === "do" ? command.after : command.before,
        updatedAt: new Date().toISOString(),
      };
      return commit(document);
    case "createClip":
    case "deleteClip":
    case "renameClip":
    case "setClipDuration":
    case "setClipLoop":
    case "addTrack":
    case "deleteTrack":
    case "addKeyframe":
    case "updateKeyframe":
    case "deleteKeyframe":
      return issue("command", "Unhandled animation command");
    default: {
      const unreachable: never = command;
      return issue("command", `Unsupported command ${String(unreachable)}`);
    }
  }
}

function insertAdded(
  document: SceneDocument,
  command: Extract<EditorCommand, { type: "addObject" }>,
): CoreResult<SceneDocument> {
  if (command.entity === "object") {
    if (document.objects[command.object.id] !== undefined) {
      return issue(`objects.${command.object.id}`, "Object id already exists");
    }
    document.objects[command.object.id] = clone(command.object);
    document.rootIds = [...command.rootIdsAfter];
    return coreOk(document);
  }
  if (command.entity === "light") {
    if (document.lights[command.light.id] !== undefined) {
      return issue(`lights.${command.light.id}`, "Light id already exists");
    }
    document.lights[command.light.id] = clone(command.light);
    return coreOk(document);
  }
  if (document.cameras[command.camera.id] !== undefined) {
    return issue(`cameras.${command.camera.id}`, "Camera id already exists");
  }
  document.cameras[command.camera.id] = clone(command.camera);
  return coreOk(document);
}

function removeAdded(
  document: SceneDocument,
  command: Extract<EditorCommand, { type: "addObject" }>,
): CoreResult<SceneDocument> {
  if (command.entity === "object") {
    delete document.objects[command.object.id];
    document.rootIds = [...command.rootIdsBefore];
    return coreOk(document);
  }
  if (command.entity === "light") {
    delete document.lights[command.light.id];
    return coreOk(document);
  }
  delete document.cameras[command.camera.id];
  return coreOk(document);
}

function removeDeleted(
  document: SceneDocument,
  command: Extract<EditorCommand, { type: "deleteObject" }>,
): CoreResult<SceneDocument> {
  if (command.entity === "object") {
    removeTracksFromDocument(document, command.removedAnimationTracks);
    for (const object of command.objects) {
      delete document.objects[object.id];
    }
    document.rootIds = [...command.rootIdsAfter];
    return coreOk(document);
  }
  if (command.entity === "light") {
    delete document.lights[command.light.id];
    return coreOk(document);
  }
  delete document.cameras[command.camera.id];
  document.activeCameraId = command.activeCameraIdAfter;
  return coreOk(document);
}

function restoreDeleted(
  document: SceneDocument,
  command: Extract<EditorCommand, { type: "deleteObject" }>,
): CoreResult<SceneDocument> {
  if (command.entity === "object") {
    for (const object of command.objects) {
      document.objects[object.id] = clone(object);
    }
    document.rootIds = [...command.rootIdsBefore];
    restoreTracksOnDocument(document, command.removedAnimationTracks);
    return coreOk(document);
  }
  if (command.entity === "light") {
    document.lights[command.light.id] = clone(command.light);
    return coreOk(document);
  }
  document.cameras[command.camera.id] = clone(command.camera);
  document.activeCameraId = command.activeCameraIdBefore;
  return coreOk(document);
}

function writeTransform(
  document: SceneDocument,
  objectId: string,
  transform: Transform,
): CoreResult<SceneDocument> {
  const existing = requireObject(document, objectId);
  if (!existing.ok) {
    return existing;
  }
  document.objects[objectId] = {
    ...existing.data,
    transform: clone(transform),
  };
  return coreOk(document);
}

function writeName(
  document: SceneDocument,
  objectId: string,
  name: string,
): CoreResult<SceneDocument> {
  const existing = requireObject(document, objectId);
  if (!existing.ok) {
    return existing;
  }
  document.objects[objectId] = { ...existing.data, name };
  return coreOk(document);
}

function applyGroup(
  document: SceneDocument,
  command: Extract<EditorCommand, { type: "groupObjects" }>,
): CoreResult<SceneDocument> {
  document.objects[command.group.id] = clone(command.group);
  for (const member of command.members) {
    const existing = document.objects[member.id];
    if (existing === undefined) {
      return issue(`objects.${member.id}`, "Unknown object id");
    }
    document.objects[member.id] = { ...existing, parentId: command.group.id };
  }
  document.rootIds = [...command.rootIdsAfter];
  return coreOk(document);
}

function undoGroup(
  document: SceneDocument,
  command: Extract<EditorCommand, { type: "groupObjects" }>,
): CoreResult<SceneDocument> {
  for (const member of command.members) {
    const existing = document.objects[member.id];
    if (existing === undefined) {
      return issue(`objects.${member.id}`, "Unknown object id");
    }
    document.objects[member.id] = {
      ...existing,
      parentId: member.parentIdBefore,
    };
  }
  delete document.objects[command.group.id];
  document.rootIds = [...command.rootIdsBefore];
  return coreOk(document);
}

function applyUngroup(
  document: SceneDocument,
  command: Extract<EditorCommand, { type: "ungroupObjects" }>,
): CoreResult<SceneDocument> {
  for (const child of command.children) {
    const existing = document.objects[child.id];
    if (existing === undefined) {
      return issue(`objects.${child.id}`, "Unknown object id");
    }
    document.objects[child.id] = {
      ...existing,
      parentId: child.parentIdAfter,
    };
  }
  delete document.objects[command.groupId];
  document.rootIds = [...command.rootIdsAfter];
  return coreOk(document);
}

function undoUngroup(
  document: SceneDocument,
  command: Extract<EditorCommand, { type: "ungroupObjects" }>,
): CoreResult<SceneDocument> {
  document.objects[command.groupId] = clone(command.group);
  for (const child of command.children) {
    const existing = document.objects[child.id];
    if (existing === undefined) {
      return issue(`objects.${child.id}`, "Unknown object id");
    }
    document.objects[child.id] = {
      ...existing,
      parentId: child.parentIdBefore,
    };
  }
  document.rootIds = [...command.rootIdsBefore];
  return coreOk(document);
}

function applyDuplicate(
  document: SceneDocument,
  command: Extract<EditorCommand, { type: "duplicateObjects" }>,
): CoreResult<SceneDocument> {
  for (const object of command.objects) {
    document.objects[object.id] = clone(object);
  }
  document.rootIds = [...command.rootIdsAfter];
  return coreOk(document);
}

function undoDuplicate(
  document: SceneDocument,
  command: Extract<EditorCommand, { type: "duplicateObjects" }>,
): CoreResult<SceneDocument> {
  for (const object of command.objects) {
    delete document.objects[object.id];
  }
  document.rootIds = [...command.rootIdsBefore];
  return coreOk(document);
}

function writeAddMaterialAndAssign(
  document: SceneDocument,
  command: AddMaterialAndAssignCommand,
): CoreResult<SceneDocument> {
  const existing = requireObject(document, command.objectId);
  if (!existing.ok) {
    return existing;
  }
  if (existing.data.type !== "mesh") {
    return issue(`objects.${command.objectId}`, "Groups have no material");
  }
  document.materials[command.material.id] = clone(command.material);
  document.objects[command.objectId] = {
    ...existing.data,
    materialId: command.material.id,
  };
  return coreOk(document);
}

function undoAddMaterialAndAssign(
  document: SceneDocument,
  command: AddMaterialAndAssignCommand,
): CoreResult<SceneDocument> {
  const existing = requireObject(document, command.objectId);
  if (!existing.ok) {
    return existing;
  }
  if (existing.data.type !== "mesh") {
    return issue(`objects.${command.objectId}`, "Groups have no material");
  }
  document.objects[command.objectId] = {
    ...existing.data,
    materialId: command.beforeMaterialId,
  };
  delete document.materials[command.material.id];
  return coreOk(document);
}

function writeUpsertAssetManifestEntry(
  document: SceneDocument,
  entry: AssetManifestEntry,
): CoreResult<SceneDocument> {
  const index = document.assetManifest.findIndex(
    (manifestEntry) => manifestEntry.id === entry.id,
  );
  if (index === -1) {
    document.assetManifest = [...document.assetManifest, clone(entry)];
  } else {
    const next = [...document.assetManifest];
    next[index] = clone(entry);
    document.assetManifest = next;
  }
  return coreOk(document);
}

function writeRemoveAssetManifestEntry(
  document: SceneDocument,
  assetId: string,
): CoreResult<SceneDocument> {
  const next = document.assetManifest.filter(
    (manifestEntry) => manifestEntry.id !== assetId,
  );
  if (next.length === document.assetManifest.length) {
    return issue(`assetManifest.${assetId}`, "Unknown asset id");
  }
  document.assetManifest = next;
  return coreOk(document);
}

function writeRestoreAssetManifestEntry(
  document: SceneDocument,
  before: AssetManifestEntry | null,
  after: AssetManifestEntry,
): CoreResult<SceneDocument> {
  if (before === null) {
    return writeRemoveAssetManifestEntry(document, after.id);
  }
  return writeUpsertAssetManifestEntry(document, before);
}

function writeMaterialAssignment(
  document: SceneDocument,
  objectId: string,
  materialId: string,
): CoreResult<SceneDocument> {
  const existing = requireObject(document, objectId);
  if (!existing.ok) {
    return existing;
  }
  if (existing.data.type !== "mesh") {
    return issue(`objects.${objectId}`, "Groups have no material");
  }
  document.objects[objectId] = { ...existing.data, materialId };
  return coreOk(document);
}

function writeMaterialFields(
  document: SceneDocument,
  materialId: string,
  material: StandardMaterial,
): CoreResult<SceneDocument> {
  if (document.materials[materialId] === undefined) {
    return issue(`materials.${materialId}`, "Unknown material id");
  }
  document.materials[materialId] = clone(material);
  return coreOk(document);
}

function writeCamera(
  document: SceneDocument,
  cameraId: string,
  camera: PerspectiveCamera,
  activeCameraId: string,
): CoreResult<SceneDocument> {
  if (document.cameras[cameraId] === undefined) {
    return issue(`cameras.${cameraId}`, "Unknown camera id");
  }
  document.cameras[cameraId] = clone(camera);
  document.activeCameraId = activeCameraId;
  return coreOk(document);
}

function writeParent(
  document: SceneDocument,
  objectId: string,
  parentId: string | null,
  rootIds: string[],
): CoreResult<SceneDocument> {
  const existing = requireObject(document, objectId);
  if (!existing.ok) {
    return existing;
  }
  document.objects[objectId] = { ...existing.data, parentId };
  document.rootIds = [...rootIds];
  return coreOk(document);
}

function writeVisible(
  document: SceneDocument,
  objectId: string,
  visible: boolean,
): CoreResult<SceneDocument> {
  const existing = requireObject(document, objectId);
  if (!existing.ok) {
    return existing;
  }
  document.objects[objectId] = { ...existing.data, visible };
  return coreOk(document);
}

function applyObjectTransforms(
  document: SceneDocument,
  command: Extract<EditorCommand, { type: "applyObjectTransforms" }>,
  direction: ApplyDirection,
): CoreResult<SceneDocument> {
  for (const change of command.changes) {
    const existing = requireObject(document, change.objectId);
    if (!existing.ok) {
      return existing;
    }
    const transform =
      direction === "do" ? change.after : change.before;
    document.objects[change.objectId] = {
      ...existing.data,
      transform: clone(transform),
    };
  }
  return coreOk(document);
}

function writePivotOffset(
  document: SceneDocument,
  objectId: string,
  offset: Vec3 | null,
): CoreResult<SceneDocument> {
  const existing = requireObject(document, objectId);
  if (!existing.ok) {
    return existing;
  }
  if (offset === null) {
    const next = { ...existing.data };
    delete next.pivotOffset;
    document.objects[objectId] = next;
  } else {
    document.objects[objectId] = {
      ...existing.data,
      pivotOffset: clone(offset),
    };
  }
  return coreOk(document);
}

function writeLocked(
  document: SceneDocument,
  objectId: string,
  locked: boolean,
): CoreResult<SceneDocument> {
  const existing = requireObject(document, objectId);
  if (!existing.ok) {
    return existing;
  }
  if (locked) {
    document.objects[objectId] = { ...existing.data, locked: true };
  } else {
    const next = { ...existing.data };
    delete next.locked;
    document.objects[objectId] = next;
  }
  return coreOk(document);
}

function writeGeometry(
  document: SceneDocument,
  objectId: string,
  geometry: MeshGeometry,
): CoreResult<SceneDocument> {
  const existing = requireObject(document, objectId);
  if (!existing.ok) {
    return existing;
  }
  if (existing.data.type !== "mesh") {
    return issue(`objects.${objectId}`, "Groups have no geometry");
  }
  document.objects[objectId] = { ...existing.data, geometry: clone(geometry) };
  return coreOk(document);
}

function ensureCollectionsRecord(document: SceneDocument): Record<
  string,
  SceneDocument["collections"][string]
> {
  if (document.collections === undefined) {
    document.collections = {};
  }
  return document.collections;
}

function applyAddCollection(
  document: SceneDocument,
  command: Extract<EditorCommand, { type: "addCollection" }>,
  direction: ApplyDirection,
): CoreResult<SceneDocument> {
  const collections = ensureCollectionsRecord(document);
  if (direction === "undo") {
    const nextCollections = { ...collections };
    delete nextCollections[command.collection.id];
    document.collections = nextCollections;
    return coreOk(document);
  }
  document.collections = {
    ...collections,
    [command.collection.id]: clone(command.collection),
  };
  return coreOk(document);
}

function writeCollectionName(
  document: SceneDocument,
  collectionId: string,
  name: string,
): CoreResult<SceneDocument> {
  const existing = ensureCollectionsRecord(document)[collectionId];
  if (existing === undefined) {
    return issue(`collections.${collectionId}`, "Unknown collection");
  }
  document.collections = {
    ...document.collections,
    [collectionId]: { ...existing, name },
  };
  return coreOk(document);
}

function applyDeleteCollection(
  document: SceneDocument,
  command: Extract<EditorCommand, { type: "deleteCollection" }>,
  direction: ApplyDirection,
): CoreResult<SceneDocument> {
  const collections = ensureCollectionsRecord(document);
  if (direction === "undo") {
    document.collections = {
      ...collections,
      [command.collectionId]: clone(command.collection),
    };
    for (const entry of command.clearedObjectIds) {
      const cleared = writeObjectCollection(
        document,
        entry.objectId,
        entry.before,
      );
      if (!cleared.ok) {
        return cleared;
      }
    }
    return coreOk(document);
  }
  for (const entry of command.clearedObjectIds) {
    const cleared = writeObjectCollection(document, entry.objectId, null);
    if (!cleared.ok) {
      return cleared;
    }
  }
  const nextCollections = { ...collections };
  delete nextCollections[command.collectionId];
  document.collections = nextCollections;
  return coreOk(document);
}

function writeObjectCollection(
  document: SceneDocument,
  objectId: string,
  collectionId: string | null,
): CoreResult<SceneDocument> {
  const existing = requireObject(document, objectId);
  if (!existing.ok) {
    return existing;
  }
  if (collectionId === null) {
    const next = { ...existing.data };
    delete next.collectionId;
    document.objects[objectId] = next;
    return coreOk(document);
  }
  document.objects[objectId] = {
    ...existing.data,
    collectionId,
  };
  return coreOk(document);
}

function writeLight(
  document: SceneDocument,
  lightId: string,
  light: SceneLight,
): CoreResult<SceneDocument> {
  if (document.lights[lightId] === undefined) {
    return issue(`lights.${lightId}`, "Unknown light id");
  }
  document.lights[lightId] = clone(light);
  return coreOk(document);
}
