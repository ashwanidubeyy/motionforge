import {
  addObjectToScene,
  addPrimitiveToScene,
  createDefaultScene,
  createPrimitiveObject,
} from "@motionforge/core";
import { beforeEach, describe, expect, it } from "vitest";
import {
  deleteHierarchyObject,
  groupHierarchyObjects,
  renameHierarchyObject,
  reparentHierarchyObject,
  setHierarchyObjectVisible,
  toggleHierarchyObjectVisible,
} from "./hierarchy-edits";
import { undoSceneEdit } from "./scene-command-executor";
import { useHistoryStore } from "../stores/history-store";
import { useSceneStore } from "../stores/scene-store";

function resetStores(document = createDefaultScene()): void {
  useSceneStore.setState({
    document,
    editorCameraEpoch: 0,
    setDocument: useSceneStore.getState().setDocument,
    replaceDocument: useSceneStore.getState().replaceDocument,
  });
  useHistoryStore.getState().resetHistory(document);
}

function seedTwoRoots(): {
  document: ReturnType<typeof createDefaultScene>;
  left: string;
  right: string;
} {
  let document = createDefaultScene();
  const a = addPrimitiveToScene(document, "sphere", { name: "Left" });
  expect(a.ok).toBe(true);
  if (!a.ok) {
    throw new Error("seed failed");
  }
  document = a.data;
  const left = document.rootIds[document.rootIds.length - 1];
  expect(left).toBeDefined();
  const b = addPrimitiveToScene(document, "cube", { name: "Right" });
  expect(b.ok).toBe(true);
  if (!b.ok) {
    throw new Error("seed failed");
  }
  const right = b.data.rootIds[b.data.rootIds.length - 1];
  expect(right).toBeDefined();
  if (left === undefined || right === undefined) {
    throw new Error("seed failed");
  }
  return { document: b.data, left, right };
}

describe("hierarchy edits through executor", () => {
  beforeEach(() => {
    resetStores();
  });

  it("renames an object and undoes", () => {
    const { document, left } = seedTwoRoots();
    resetStores(document);
    const renamed = renameHierarchyObject(left, "Port");
    expect(renamed.ok).toBe(true);
    expect(useSceneStore.getState().document.objects[left]?.name).toBe("Port");
    const undone = undoSceneEdit();
    expect(undone.ok).toBe(true);
    expect(useSceneStore.getState().document.objects[left]?.name).toBe("Left");
  });

  it("rejects an empty rename", () => {
    const { document, left } = seedTwoRoots();
    resetStores(document);
    const result = renameHierarchyObject(left, "   ");
    expect(result.ok).toBe(false);
  });

  it("deletes a subtree and undoes", () => {
    const document = createDefaultScene();
    const parent = addPrimitiveToScene(document, "cube", { name: "Parent" });
    expect(parent.ok).toBe(true);
    if (!parent.ok) {
      return;
    }
    const parentId = parent.data.rootIds[0];
    expect(parentId).toBeDefined();
    if (parentId === undefined) {
      return;
    }
    const child = createPrimitiveObject("sphere", {
      name: "Child",
      parentId,
    });
    const withChild = addObjectToScene(parent.data, child);
    expect(withChild.ok).toBe(true);
    if (!withChild.ok) {
      return;
    }
    resetStores(withChild.data);
    const deleted = deleteHierarchyObject(parentId);
    expect(deleted.ok).toBe(true);
    expect(useSceneStore.getState().document.objects[parentId]).toBeUndefined();
    expect(useSceneStore.getState().document.objects[child.id]).toBeUndefined();
    const undone = undoSceneEdit();
    expect(undone.ok).toBe(true);
    expect(useSceneStore.getState().document.objects[parentId]?.name).toBe(
      "Parent",
    );
    expect(useSceneStore.getState().document.objects[child.id]?.parentId).toBe(
      parentId,
    );
  });

  it("groups as one history entry and undoes", () => {
    const { document, left, right } = seedTwoRoots();
    resetStores(document);
    const grouped = groupHierarchyObjects([left, right]);
    expect(grouped.ok).toBe(true);
    expect(useHistoryStore.getState().history.undo).toHaveLength(1);
    expect(useHistoryStore.getState().history.undo[0]?.commands).toHaveLength(
      1,
    );
    expect(useHistoryStore.getState().history.undo[0]?.commands[0]?.type).toBe(
      "groupObjects",
    );
    const undone = undoSceneEdit();
    expect(undone.ok).toBe(true);
    expect(useSceneStore.getState().document.objects[left]?.parentId).toBe(
      null,
    );
    expect(useSceneStore.getState().document.objects[right]?.parentId).toBe(
      null,
    );
  });

  it("refuses grouping fewer than two objects", () => {
    const { document, left } = seedTwoRoots();
    resetStores(document);
    expect(groupHierarchyObjects([left]).ok).toBe(false);
    expect(groupHierarchyObjects([]).ok).toBe(false);
  });

  it("reparents and rejects invalid parents", () => {
    const { document, left, right } = seedTwoRoots();
    resetStores(document);
    const moved = reparentHierarchyObject(right, left);
    expect(moved.ok).toBe(true);
    expect(useSceneStore.getState().document.objects[right]?.parentId).toBe(
      left,
    );
    const cycle = reparentHierarchyObject(left, right);
    expect(cycle.ok).toBe(false);
    const self = reparentHierarchyObject(left, left);
    expect(self.ok).toBe(false);
    const undone = undoSceneEdit();
    expect(undone.ok).toBe(true);
    expect(useSceneStore.getState().document.objects[right]?.parentId).toBe(
      null,
    );
  });

  it("toggles visibility and undoes", () => {
    const { document, left } = seedTwoRoots();
    resetStores(document);
    expect(useSceneStore.getState().document.objects[left]?.visible).toBe(true);
    const hidden = toggleHierarchyObjectVisible(left);
    expect(hidden.ok).toBe(true);
    expect(useSceneStore.getState().document.objects[left]?.visible).toBe(
      false,
    );
    const undone = undoSceneEdit();
    expect(undone.ok).toBe(true);
    expect(useSceneStore.getState().document.objects[left]?.visible).toBe(true);
  });

  it("sets visibility explicitly", () => {
    const { document, left } = seedTwoRoots();
    resetStores(document);
    const hidden = setHierarchyObjectVisible(left, false);
    expect(hidden.ok).toBe(true);
    expect(useSceneStore.getState().document.objects[left]?.visible).toBe(
      false,
    );
  });
});
