import {
  coreErr,
  defaultFactoryDeps,
  type CoreResult,
} from "@motionforge/core";
import {
  createDeleteCommand,
  createGroupObjectsCommand,
  createRenameCommand,
  createSetParentCommand,
  createSetLockedCommand,
  createSetVisibleCommand,
  createUngroupObjectsCommand,
} from "@motionforge/editor";
import type { GroupObject, SceneDocument } from "@motionforge/schema";
import { useSelectionStore } from "../stores/selection-store";
import { useSceneStore } from "../stores/scene-store";
import { allocateGroupName } from "./group-naming";
import { executeSceneCommand } from "./scene-command-executor";

const identityTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  scale: { x: 1, y: 1, z: 1 },
};

function currentDocument(): SceneDocument {
  return useSceneStore.getState().document;
}

export function createGroupObject(document: SceneDocument): GroupObject {
  return {
    id: defaultFactoryDeps.idGenerator(),
    name: allocateGroupName(document),
    type: "group",
    parentId: null,
    visible: true,
    transform: {
      position: { ...identityTransform.position },
      rotation: { ...identityTransform.rotation },
      scale: { ...identityTransform.scale },
    },
  };
}

export function renameHierarchyObject(
  objectId: string,
  name: string,
): CoreResult<SceneDocument> {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return coreErr([{ path: "name", message: "Name cannot be empty" }]);
  }
  const draft = createRenameCommand(currentDocument(), objectId, trimmed);
  if (!draft.ok) {
    return draft;
  }
  return executeSceneCommand(draft.data);
}

export function deleteHierarchyObject(
  objectId: string,
): CoreResult<SceneDocument> {
  const draft = createDeleteCommand(currentDocument(), objectId);
  if (!draft.ok) {
    return draft;
  }
  return executeSceneCommand(draft.data);
}

export function setHierarchyObjectVisible(
  objectId: string,
  visible: boolean,
): CoreResult<SceneDocument> {
  const draft = createSetVisibleCommand(currentDocument(), objectId, visible);
  if (!draft.ok) {
    return draft;
  }
  return executeSceneCommand(draft.data);
}

export function setHierarchyObjectLocked(
  objectId: string,
  locked: boolean,
): CoreResult<SceneDocument> {
  const draft = createSetLockedCommand(currentDocument(), objectId, locked);
  if (!draft.ok) {
    return draft;
  }
  return executeSceneCommand(draft.data);
}

export function toggleHierarchyObjectLocked(
  objectId: string,
): CoreResult<SceneDocument> {
  const object = currentDocument().objects[objectId];
  if (object === undefined) {
    return coreErr([
      { path: `objects.${objectId}`, message: "Unknown object id" },
    ]);
  }
  return setHierarchyObjectLocked(objectId, object.locked !== true);
}

export function toggleHierarchyObjectVisible(
  objectId: string,
): CoreResult<SceneDocument> {
  const object = currentDocument().objects[objectId];
  if (object === undefined) {
    return coreErr([
      { path: `objects.${objectId}`, message: "Unknown object id" },
    ]);
  }
  return setHierarchyObjectVisible(objectId, !object.visible);
}

export function ungroupHierarchyObject(
  groupId: string,
): CoreResult<SceneDocument> {
  const draft = createUngroupObjectsCommand(currentDocument(), groupId);
  if (!draft.ok) {
    return draft;
  }
  return executeSceneCommand(draft.data);
}

export function groupHierarchyObjects(
  memberIds: string[],
): CoreResult<SceneDocument> {
  if (memberIds.length === 0) {
    return coreErr([
      { path: "groupObjects", message: "Group requires at least one object" },
    ]);
  }
  const unique = [...new Set(memberIds)];
  if (unique.length < 2) {
    return coreErr([
      {
        path: "groupObjects",
        message: "Select at least two objects to group",
      },
    ]);
  }
  const document = currentDocument();
  const group = createGroupObject(document);
  const draft = createGroupObjectsCommand(document, group, unique);
  if (!draft.ok) {
    return draft;
  }
  const result = executeSceneCommand(draft.data);
  if (result.ok) {
    useSelectionStore.getState().select({ kind: "object", id: group.id });
  }
  return result;
}

export function reparentHierarchyObject(
  objectId: string,
  parentId: string | null,
): CoreResult<SceneDocument> {
  const draft = createSetParentCommand(currentDocument(), objectId, parentId);
  if (!draft.ok) {
    return draft;
  }
  return executeSceneCommand(draft.data);
}
