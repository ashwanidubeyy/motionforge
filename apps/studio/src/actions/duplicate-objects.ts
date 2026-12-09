import {
  coreErr,
  defaultFactoryDeps,
  type CoreResult,
} from "@motionforge/core";
import { createDuplicateObjectsCommand } from "@motionforge/editor";
import type { SceneDocument, SceneObject } from "@motionforge/schema";
import { useSelectionStore } from "../stores/selection-store";
import { useSceneStore } from "../stores/scene-store";
import { allocateCopyName } from "./copy-naming";
import { executeSceneCommand } from "./scene-command-executor";

const DUPLICATE_OFFSET = { x: 1, y: 0, z: 1 } as const;

function descendantIdsOrdered(
  document: SceneDocument,
  rootId: string,
): string[] {
  const ordered: string[] = [rootId];
  const queue = [rootId];
  while (queue.length > 0) {
    const parentId = queue.shift();
    if (parentId === undefined) {
      continue;
    }
    for (const object of Object.values(document.objects)) {
      if (object.parentId === parentId) {
        ordered.push(object.id);
        queue.push(object.id);
      }
    }
  }
  return ordered;
}

function selectionRoots(document: SceneDocument, sourceIds: string[]): string[] {
  const selected = new Set(sourceIds);
  return sourceIds.filter((id) => {
    let parentId = document.objects[id]?.parentId ?? null;
    while (parentId !== null) {
      if (selected.has(parentId)) {
        return false;
      }
      parentId = document.objects[parentId]?.parentId ?? null;
    }
    return true;
  });
}

function buildDuplicateObjects(
  document: SceneDocument,
  sourceIds: string[],
): { objects: SceneObject[]; newRootIds: string[] } {
  const idGenerator = defaultFactoryDeps.idGenerator;
  const roots = selectionRoots(document, sourceIds);
  const idMap = new Map<string, string>();
  const duplicates: SceneObject[] = [];

  for (const rootId of roots) {
    const sourceIdsInSubtree = descendantIdsOrdered(document, rootId);
    for (const sourceId of sourceIdsInSubtree) {
      const source = document.objects[sourceId];
      if (source === undefined) {
        continue;
      }
      idMap.set(sourceId, idGenerator());
    }
  }

  let workingDocument = document;
  for (const rootId of roots) {
    const sourceIdsInSubtree = descendantIdsOrdered(document, rootId);
    for (const sourceId of sourceIdsInSubtree) {
      const source = document.objects[sourceId];
      const newId = idMap.get(sourceId);
      if (source === undefined || newId === undefined) {
        continue;
      }
      const parentId =
        source.parentId === null
          ? null
          : (idMap.get(source.parentId) ?? source.parentId);
      const isDuplicateRoot = sourceId === rootId;
      const name = isDuplicateRoot
        ? allocateCopyName(workingDocument, source.name)
        : source.name;
      const transform = structuredClone(source.transform);
      if (isDuplicateRoot) {
        transform.position = {
          x: transform.position.x + DUPLICATE_OFFSET.x,
          y: transform.position.y + DUPLICATE_OFFSET.y,
          z: transform.position.z + DUPLICATE_OFFSET.z,
        };
      }
      const duplicate: SceneObject = {
        ...structuredClone(source),
        id: newId,
        name,
        parentId,
        transform,
      };
      duplicates.push(duplicate);
      workingDocument = {
        ...workingDocument,
        objects: { ...workingDocument.objects, [newId]: duplicate },
      };
    }
  }

  const newRootIds = roots
    .map((rootId) => idMap.get(rootId))
    .filter((id): id is string => id !== undefined);

  return { objects: duplicates, newRootIds };
}

export function duplicateHierarchyObjects(
  sourceIds: string[],
): CoreResult<SceneDocument> {
  if (sourceIds.length === 0) {
    return coreErr([
      { path: "duplicateObjects", message: "Select at least one object" },
    ]);
  }
  const document = useSceneStore.getState().document;
  const { objects, newRootIds } = buildDuplicateObjects(document, sourceIds);
  const draft = createDuplicateObjectsCommand(document, objects);
  if (!draft.ok) {
    return draft;
  }
  const result = executeSceneCommand(draft.data);
  if (!result.ok) {
    return result;
  }
  const primaryRootId = newRootIds[0];
  if (primaryRootId !== undefined) {
    useSelectionStore.getState().select(
      { kind: "object", id: primaryRootId },
      { toggle: false },
    );
    for (let index = 1; index < newRootIds.length; index += 1) {
      const id = newRootIds[index];
      if (id === undefined) {
        continue;
      }
      useSelectionStore.getState().select(
        { kind: "object", id },
        { toggle: true },
      );
    }
  }
  return result;
}

export function duplicateCurrentSelection(): CoreResult<SceneDocument> {
  const ids = useSelectionStore
    .getState()
    .selections.filter((item) => item.kind === "object")
    .map((item) => item.id);
  return duplicateHierarchyObjects(ids);
}