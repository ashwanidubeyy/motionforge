import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import type { CommandDraft } from "./command-types.js";
import type { SceneCollection, SceneDocument } from "@motionforge/schema";

function fail(path: string, message: string): CoreResult<CommandDraft> {
  return coreErr([{ path, message }]);
}

function readCollectionId(
  object: SceneDocument["objects"][string] | undefined,
): string | null {
  if (object === undefined) {
    return null;
  }
  const value = object.collectionId;
  if (value === undefined || value === null) {
    return null;
  }
  return value;
}

export function createAddCollectionCommand(
  document: SceneDocument,
  collection: SceneCollection,
): CoreResult<CommandDraft> {
  const collections = document.collections ?? {};
  if (collection.id in collections) {
    return fail(`collections.${collection.id}`, "Collection already exists");
  }
  return coreOk({
    type: "addCollection",
    collection: { ...collection },
  });
}

export function createRenameCollectionCommand(
  document: SceneDocument,
  collectionId: string,
  name: string,
): CoreResult<CommandDraft> {
  const existing = document.collections[collectionId];
  if (existing === undefined) {
    return fail(`collections.${collectionId}`, "Unknown collection");
  }
  if (existing.name === name) {
    return fail(`collections.${collectionId}.name`, "Name unchanged");
  }
  return coreOk({
    type: "renameCollection",
    collectionId,
    before: existing.name,
    after: name,
  });
}

export function createDeleteCollectionCommand(
  document: SceneDocument,
  collectionId: string,
): CoreResult<CommandDraft> {
  const collection = document.collections[collectionId];
  if (collection === undefined) {
    return fail(`collections.${collectionId}`, "Unknown collection");
  }
  const clearedObjectIds: { objectId: string; before: string | null }[] = [];
  for (const [objectId, object] of Object.entries(document.objects)) {
    if (readCollectionId(object) === collectionId) {
      clearedObjectIds.push({ objectId, before: collectionId });
    }
  }
  return coreOk({
    type: "deleteCollection",
    collectionId,
    collection: { ...collection },
    clearedObjectIds,
  });
}

export function createSetObjectCollectionCommand(
  document: SceneDocument,
  objectId: string,
  after: string | null,
): CoreResult<CommandDraft> {
  const object = document.objects[objectId];
  if (object === undefined) {
    return fail(`objects.${objectId}`, "Unknown object id");
  }
  if (after !== null && !(after in document.collections)) {
    return fail(`collections.${after}`, "Unknown collection");
  }
  const before = readCollectionId(object);
  if (before === after) {
    return fail(`objects.${objectId}.collectionId`, "Collection unchanged");
  }
  return coreOk({
    type: "setObjectCollection",
    objectId,
    before,
    after,
  });
}