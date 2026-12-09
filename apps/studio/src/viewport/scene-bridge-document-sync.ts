import type { SceneDocument } from "@motionforge/schema";
import type { SceneHandle } from "@motionforge/runtime";
import { deferTransformPatchDuringClipPreview } from "../playback/defer-transform-patch-during-preview";
import {
  handleMatchesDocument,
  operationsNeedFullRebuild,
} from "./scene-bridge-sync";
import { diffScenes, type SceneOperation } from "./scene-sync/diff-scenes";

export type DocumentSyncPlan =
  | { kind: "skip" }
  | { kind: "advance-synced"; syncedDocument: SceneDocument }
  | { kind: "epoch-rebuild"; document: SceneDocument }
  | { kind: "rebuild"; document: SceneDocument }
  | { kind: "patch"; document: SceneDocument; operations: SceneOperation[] };

export function planDocumentSync(input: {
  syncedDocument: SceneDocument | null;
  nextDocument: SceneDocument;
  editorCameraEpoch: number;
  previousEpoch: number;
  handle: SceneHandle | null;
  deferWhileGizmoPointer: boolean;
}): DocumentSyncPlan {
  const {
    syncedDocument,
    nextDocument,
    editorCameraEpoch,
    previousEpoch,
    handle,
    deferWhileGizmoPointer,
  } = input;

  if (editorCameraEpoch !== previousEpoch) {
    return { kind: "epoch-rebuild", document: nextDocument };
  }

  if (nextDocument === syncedDocument) {
    return { kind: "skip" };
  }

  if (syncedDocument === null) {
    if (handle === null) {
      return { kind: "rebuild", document: nextDocument };
    }
    if (handleMatchesDocument(handle, nextDocument)) {
      return { kind: "advance-synced", syncedDocument: nextDocument };
    }
    return { kind: "rebuild", document: nextDocument };
  }

  if (deferWhileGizmoPointer) {
    return { kind: "skip" };
  }

  if (
    handle !== null &&
    handleMatchesDocument(handle, nextDocument) &&
    !handleMatchesDocument(handle, syncedDocument)
  ) {
    return { kind: "advance-synced", syncedDocument: nextDocument };
  }

  let operations = diffScenes(syncedDocument, nextDocument);
  operations = operations.filter(
    (operation) =>
      operation.type !== "updateTransform" ||
      !deferTransformPatchDuringClipPreview(operation.id),
  );

  if (operations.length === 0) {
    return { kind: "advance-synced", syncedDocument: nextDocument };
  }

  if (handle === null) {
    return { kind: "rebuild", document: nextDocument };
  }

  if (
    operationsNeedFullRebuild(handle, syncedDocument, operations) ||
    !handleMatchesDocument(handle, syncedDocument)
  ) {
    return { kind: "rebuild", document: nextDocument };
  }

  return { kind: "patch", document: nextDocument, operations };
}
