import type { SceneDocument } from "@motionforge/schema";
import type { SceneHandle } from "@motionforge/runtime";
import type { SceneOperation } from "./scene-sync/diff-scenes";

export function objectIdsForDocument(document: SceneDocument): Set<string> {
  return new Set(Object.keys(document.objects));
}

export function objectIdsForHandle(handle: SceneHandle): Set<string> {
  return new Set(handle.objectMap.keys());
}

export function sameObjectIdSet(left: Set<string>, right: Set<string>): boolean {
  if (left.size !== right.size) {
    return false;
  }
  for (const id of left) {
    if (!right.has(id)) {
      return false;
    }
  }
  return true;
}

export function handleMatchesDocument(
  handle: SceneHandle,
  document: SceneDocument,
): boolean {
  return sameObjectIdSet(
    objectIdsForHandle(handle),
    objectIdsForDocument(document),
  );
}

export function operationsAreTransformOnly(
  operations: SceneOperation[],
): boolean {
  if (operations.length === 0) {
    return true;
  }
  return operations.every((operation) => operation.type === "updateTransform");
}

export function operationsNeedFullRebuild(
  handle: SceneHandle,
  syncedDocument: SceneDocument,
  operations: SceneOperation[],
): boolean {
  if (!operationsAreTransformOnly(operations)) {
    return true;
  }
  if (!handleMatchesDocument(handle, syncedDocument)) {
    return true;
  }
  for (const operation of operations) {
    if (
      operation.type === "add" &&
      handle.objectMap.has(operation.object.id)
    ) {
      return true;
    }
  }
  return false;
}