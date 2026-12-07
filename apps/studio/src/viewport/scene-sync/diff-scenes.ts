import type { MeshObject, SceneDocument, Transform } from "@motionforge/schema";

export type UpdateTransformOperation = {
  type: "updateTransform";
  id: string;
  transform: Transform;
};

export type AddObjectOperation = {
  type: "add";
  object: MeshObject;
};

export type RemoveObjectOperation = {
  type: "remove";
  id: string;
};

export type ReplaceObjectOperation = {
  type: "replace";
  object: MeshObject;
};

export type ReparentObjectOperation = {
  type: "reparent";
  id: string;
  parentId: string | null;
};

export type RebuildSceneOperation = {
  type: "rebuild";
};

export type SceneOperation =
  | UpdateTransformOperation
  | AddObjectOperation
  | RemoveObjectOperation
  | ReplaceObjectOperation
  | ReparentObjectOperation
  | RebuildSceneOperation;

function stableJson(value: unknown): string {
  return JSON.stringify(value);
}

function transformsEqual(left: Transform, right: Transform): boolean {
  return stableJson(left) === stableJson(right);
}

function meshGeometryEqual(left: MeshObject, right: MeshObject): boolean {
  return stableJson(left.geometry) === stableJson(right.geometry);
}

export function sceneNeedsRebuild(
  previous: SceneDocument,
  next: SceneDocument,
): boolean {
  if (previous.activeCameraId !== next.activeCameraId) {
    return true;
  }
  if (stableJson(previous.settings) !== stableJson(next.settings)) {
    return true;
  }
  if (stableJson(previous.cameras) !== stableJson(next.cameras)) {
    return true;
  }
  if (stableJson(previous.lights) !== stableJson(next.lights)) {
    return true;
  }
  if (stableJson(previous.materials) !== stableJson(next.materials)) {
    return true;
  }
  return false;
}

function documentHasOnlyMeshes(document: SceneDocument): boolean {
  return Object.values(document.objects).every((object) => object.type === "mesh");
}

function removalOrder(document: SceneDocument, removedIds: string[]): string[] {
  const depthCache = new Map<string, number>();
  const depth = (id: string): number => {
    const cached = depthCache.get(id);
    if (cached !== undefined) {
      return cached;
    }
    const object = document.objects[id];
    if (object === undefined || object.parentId === null) {
      depthCache.set(id, 0);
      return 0;
    }
    const value = depth(object.parentId) + 1;
    depthCache.set(id, value);
    return value;
  };
  return [...removedIds].sort((a, b) => depth(b) - depth(a));
}

function additionOrder(document: SceneDocument, addedIds: string[]): string[] {
  const depthCache = new Map<string, number>();
  const depth = (id: string): number => {
    const cached = depthCache.get(id);
    if (cached !== undefined) {
      return cached;
    }
    const object = document.objects[id];
    if (object === undefined || object.parentId === null) {
      depthCache.set(id, 0);
      return 0;
    }
    const value = depth(object.parentId) + 1;
    depthCache.set(id, value);
    return value;
  };
  return [...addedIds].sort((a, b) => depth(a) - depth(b));
}

function isWholesaleObjectReplace(
  previousIds: Set<string>,
  nextIds: Set<string>,
): boolean {
  if (previousIds.size === 0 || nextIds.size === 0) {
    return false;
  }
  const overlap = [...previousIds].filter((id) => nextIds.has(id)).length;
  return overlap === 0;
}

export function diffScenes(
  previous: SceneDocument,
  next: SceneDocument,
): SceneOperation[] {
  const previousIds = new Set(Object.keys(previous.objects));
  const nextIds = new Set(Object.keys(next.objects));

  if (
    sceneNeedsRebuild(previous, next) ||
    isWholesaleObjectReplace(previousIds, nextIds) ||
    !documentHasOnlyMeshes(previous) ||
    !documentHasOnlyMeshes(next)
  ) {
    return [{ type: "rebuild" }];
  }

  const operations: SceneOperation[] = [];

  const removed = [...previousIds].filter((id) => !nextIds.has(id));
  for (const id of removalOrder(previous, removed)) {
    operations.push({ type: "remove", id });
  }

  const added = [...nextIds].filter((id) => !previousIds.has(id));
  for (const id of additionOrder(next, added)) {
    const object = next.objects[id];
    if (object !== undefined && object.type === "mesh") {
      operations.push({ type: "add", object });
    }
  }

  for (const id of nextIds) {
    if (!previousIds.has(id)) {
      continue;
    }
    const prevObject = previous.objects[id];
    const nextObject = next.objects[id];
    if (
      prevObject === undefined ||
      nextObject === undefined ||
      prevObject.type !== "mesh" ||
      nextObject.type !== "mesh"
    ) {
      continue;
    }
    const parentChanged = prevObject.parentId !== nextObject.parentId;
    const replaceFieldsChanged =
      prevObject.name !== nextObject.name ||
      prevObject.visible !== nextObject.visible ||
      !meshGeometryEqual(prevObject, nextObject);

    if (replaceFieldsChanged || parentChanged) {
      if (parentChanged && !replaceFieldsChanged) {
        operations.push({
          type: "reparent",
          id,
          parentId: nextObject.parentId,
        });
      } else {
        operations.push({ type: "replace", object: nextObject });
      }
      continue;
    }

    if (!transformsEqual(prevObject.transform, nextObject.transform)) {
      operations.push({
        type: "updateTransform",
        id,
        transform: nextObject.transform,
      });
    }
  }

  return operations;
}