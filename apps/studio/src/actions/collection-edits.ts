import {
  coreErr,
  coreOk,
  defaultFactoryDeps,
  type CoreResult,
} from "@motionforge/core";
import {
  createAddCollectionCommand,
  createDeleteCollectionCommand,
  createRenameCollectionCommand,
  createSetObjectCollectionCommand,
} from "@motionforge/editor";
import type { SceneCollection, SceneDocument } from "@motionforge/schema";
import { useSceneStore } from "../stores/scene-store";
import { allocateCollectionName } from "./collection-naming";
import {
  beginSceneTransaction,
  commitSceneTransaction,
  executeSceneCommand,
  rollbackSceneTransaction,
  runSceneTransactionStep,
} from "./scene-command-executor";

function currentDocument(): SceneDocument {
  return useSceneStore.getState().document;
}

export function createNewCollection(): CoreResult<SceneDocument> {
  const document = currentDocument();
  const collection: SceneCollection = {
    id: defaultFactoryDeps.idGenerator(),
    name: allocateCollectionName(document),
  };
  const draft = createAddCollectionCommand(document, collection);
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

export function renameCollection(
  collectionId: string,
  name: string,
): CoreResult<SceneDocument> {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return coreErr([
      { path: `collections.${collectionId}.name`, message: "Name is required" },
    ]);
  }
  const document = currentDocument();
  const draft = createRenameCollectionCommand(document, collectionId, trimmed);
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

export function deleteCollection(
  collectionId: string,
): CoreResult<SceneDocument> {
  const document = currentDocument();
  const draft = createDeleteCollectionCommand(document, collectionId);
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

export function setObjectCollection(
  objectId: string,
  collectionId: string | null,
): CoreResult<SceneDocument> {
  const document = currentDocument();
  const draft = createSetObjectCollectionCommand(
    document,
    objectId,
    collectionId,
  );
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  return executeSceneCommand(draft.data);
}

export function assignSelectionToCollection(
  objectIds: readonly string[],
  collectionId: string | null,
): CoreResult<SceneDocument> {
  if (objectIds.length === 0) {
    return coreOk(currentDocument());
  }
  const opened = beginSceneTransaction("assignCollection");
  if (!opened.ok) {
    return coreErr(opened.errors);
  }
  let document = currentDocument();
  for (const objectId of objectIds) {
    const draft = createSetObjectCollectionCommand(
      document,
      objectId,
      collectionId,
    );
    if (!draft.ok) {
      rollbackSceneTransaction();
      return coreErr(draft.errors);
    }
    const stepped = runSceneTransactionStep(draft.data);
    if (!stepped.ok) {
      rollbackSceneTransaction();
      return stepped;
    }
    document = stepped.data;
  }
  return commitSceneTransaction();
}