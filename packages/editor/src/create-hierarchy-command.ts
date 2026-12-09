import { coreOk, coreErr, type CoreResult } from "@motionforge/core";
import type { SceneDocument, SceneObject } from "@motionforge/schema";
import type { CommandDraft, UngroupChildParent } from "./command-types.js";

function clone<T>(value: T): T {
  return structuredClone(value);
}

function fail(path: string, message: string): CoreResult<never> {
  return coreErr([{ path, message }]);
}

function childIds(document: SceneDocument, parentId: string): string[] {
  return Object.values(document.objects)
    .filter((object) => object.parentId === parentId)
    .map((object) => object.id);
}

export function createUngroupObjectsCommand(
  document: SceneDocument,
  groupId: string,
): CoreResult<CommandDraft> {
  const group = document.objects[groupId];
  if (group === undefined) {
    return fail(`objects.${groupId}`, "Unknown object id");
  }
  if (group.type !== "group") {
    return fail(`objects.${groupId}`, "Object is not a group");
  }
  const children = childIds(document, groupId);
  if (children.length === 0) {
    return fail(`objects.${groupId}`, "Group has no children");
  }
  const childUpdates: UngroupChildParent[] = children.map((id) => ({
    id,
    parentIdBefore: groupId,
    parentIdAfter: group.parentId,
  }));
  const rootIdsBefore = [...document.rootIds];
  const rootIdsAfter = rootIdsBefore.filter((rootId) => rootId !== groupId);
  if (group.parentId === null) {
    for (const child of childUpdates) {
      if (child.parentIdAfter === null && !rootIdsAfter.includes(child.id)) {
        rootIdsAfter.push(child.id);
      }
    }
  }
  return coreOk({
    type: "ungroupObjects",
    groupId,
    group: clone(group),
    children: childUpdates,
    rootIdsBefore,
    rootIdsAfter,
  });
}

export function createDuplicateObjectsCommand(
  document: SceneDocument,
  objects: SceneObject[],
): CoreResult<CommandDraft> {
  if (objects.length === 0) {
    return fail("duplicateObjects", "Nothing to duplicate");
  }
  const existingIds = new Set(Object.keys(document.objects));
  const newIds = new Set<string>();
  for (const object of objects) {
    if (existingIds.has(object.id)) {
      return fail(`objects.${object.id}`, "Id already exists");
    }
    if (newIds.has(object.id)) {
      return fail(`objects.${object.id}`, "Duplicate id in payload");
    }
    newIds.add(object.id);
  }
  const rootIdsBefore = [...document.rootIds];
  const addedRoots = objects
    .filter((object) => object.parentId === null)
    .map((object) => object.id);
  const rootIdsAfter = [...rootIdsBefore, ...addedRoots];
  return coreOk({
    type: "duplicateObjects",
    objects: objects.map((object) => clone(object)),
    rootIdsBefore,
    rootIdsAfter,
  });
}