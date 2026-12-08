import {
  addObjectToScene,
  addPrimitiveToScene,
  createDefaultScene,
  createPrimitiveObject,
} from "@motionforge/core";
import userEvent from "@testing-library/user-event";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UI } from "../constants/ui";
import { useSceneStore } from "../stores/scene-store";
import { useSelectionStore } from "../stores/selection-store";
import { useHistoryStore } from "../stores/history-store";
import { useHierarchyUiStore } from "../stores/hierarchy-ui-store";
import { HierarchyPanel } from "./HierarchyPanel";

function setupStores(document: ReturnType<typeof createDefaultScene>) {
  useSceneStore.setState({
    document,
    editorCameraEpoch: 0,
    setDocument: useSceneStore.getState().setDocument,
    replaceDocument: useSceneStore.getState().replaceDocument,
  });
  useHistoryStore.getState().resetHistory(document);
  useHierarchyUiStore.setState({
    pendingReparentSourceId: null,
    beginReparent: useHierarchyUiStore.getState().beginReparent,
    cancelReparent: useHierarchyUiStore.getState().cancelReparent,
  });
}

function renderHierarchy(document = useSceneStore.getState().document) {
  setupStores(document);
  const view = render(<HierarchyPanel />);
  return { ...view, queries: within(view.container) };
}

beforeEach(() => {
  useSelectionStore.setState({
    selection: null,
    selections: [],
    select: useSelectionStore.getState().select,
    clear: useSelectionStore.getState().clear,
  });
});

describe("HierarchyPanel", () => {
  it("shows the empty state when there are no objects", () => {
    renderHierarchy(createDefaultScene());
    expect(screen.getByText(UI.hierarchy.empty)).toBeInTheDocument();
  });

  it("lists root objects in rootIds order with geometry kind", () => {
    let document = createDefaultScene();
    const first = addPrimitiveToScene(document, "sphere", { name: "Alpha" });
    const second = addPrimitiveToScene(first.ok ? first.data : document, "cube", {
      name: "Beta",
    });
    expect(second.ok).toBe(true);
    if (!second.ok) {
      return;
    }
    document = second.data;
    const { queries } = renderHierarchy(document);
    expect(queries.getByText(/Alpha/)).toBeInTheDocument();
    expect(queries.getByText(/Beta/)).toBeInTheDocument();
    expect(queries.getByText(/\(sphere\)/)).toBeInTheDocument();
    expect(queries.getByText(/\(box\)/)).toBeInTheDocument();
  });

  it("nests children under their parent", () => {
    const document = createDefaultScene();
    const parent = addPrimitiveToScene(document, "cube", { name: "Parent" });
    expect(parent.ok).toBe(true);
    if (!parent.ok) {
      return;
    }
    const parentId = Object.keys(parent.data.objects)[0];
    expect(parentId).toBeDefined();
    if (parentId === undefined) {
      return;
    }
    const childMesh = createPrimitiveObject("sphere", {
      name: "Child",
      parentId,
    });
    const withChild = addObjectToScene(parent.data, childMesh);
    expect(withChild.ok).toBe(true);
    if (!withChild.ok) {
      return;
    }
    const { queries } = renderHierarchy(withChild.data);
    expect(queries.getByText(/Parent/)).toBeInTheDocument();
    expect(queries.getByText(/Child/)).toBeInTheDocument();
  });

  it("selects a row on click and sets aria-selected", async () => {
    const user = userEvent.setup();
    let document = createDefaultScene();
    const first = addPrimitiveToScene(document, "sphere", { name: "PickMe" });
    expect(first.ok).toBe(true);
    if (!first.ok) {
      return;
    }
    document = first.data;
    const objectId = document.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    const { queries } = renderHierarchy(document);
    const row = queries.getByRole("treeitem", {
      name: UI.hierarchy.rowLabel("PickMe", "sphere"),
    });
    await user.click(row);
    expect(useSelectionStore.getState().selection).toEqual({
      kind: "object",
      id: objectId,
    });
    expect(row).toHaveAttribute("aria-selected", "true");
  });

  it("selects a row with keyboard Enter", async () => {
    const user = userEvent.setup();
    const added = addPrimitiveToScene(createDefaultScene(), "cube", {
      name: "KeyTarget",
    });
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const objectId = added.data.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    const { queries } = renderHierarchy(added.data);
    const row = queries.getByRole("treeitem", {
      name: UI.hierarchy.rowLabel("KeyTarget", "box"),
    });
    row.focus();
    await user.keyboard("{Enter}");
    expect(useSelectionStore.getState().selection).toEqual({
      kind: "object",
      id: objectId,
    });
  });

  it("selects a row with keyboard Space", async () => {
    const user = userEvent.setup();
    const added = addPrimitiveToScene(createDefaultScene(), "plane", {
      name: "SpaceTarget",
    });
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const objectId = added.data.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    const { queries } = renderHierarchy(added.data);
    const row = queries.getByRole("treeitem", {
      name: UI.hierarchy.rowLabel("SpaceTarget", "plane"),
    });
    row.focus();
    await user.keyboard(" ");
    expect(useSelectionStore.getState().selection).toEqual({
      kind: "object",
      id: objectId,
    });
  });

  it("renames via the row action and prompt", async () => {
    const user = userEvent.setup();
    const promptSpy = vi.spyOn(window, "prompt").mockReturnValue("Renamed");
    const added = addPrimitiveToScene(createDefaultScene(), "sphere", {
      name: "Before",
    });
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const objectId = added.data.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    const { queries } = renderHierarchy(added.data);
    const rename = queries.getByRole("button", {
      name: UI.hierarchy.rename("Before"),
    });
    await user.click(rename);
    expect(promptSpy).toHaveBeenCalled();
    expect(useSceneStore.getState().document.objects[objectId]?.name).toBe(
      "Renamed",
    );
    promptSpy.mockRestore();
  });

  it("groups a multi-selection in one undo step", async () => {
    const user = userEvent.setup();
    let document = createDefaultScene();
    const first = addPrimitiveToScene(document, "sphere", { name: "A" });
    const second = addPrimitiveToScene(first.ok ? first.data : document, "cube", {
      name: "B",
    });
    expect(second.ok).toBe(true);
    if (!second.ok) {
      return;
    }
    document = second.data;
    const idA = document.rootIds[0];
    const idB = document.rootIds[1];
    expect(idA).toBeDefined();
    expect(idB).toBeDefined();
    if (idA === undefined || idB === undefined) {
      return;
    }
    const { queries } = renderHierarchy(document);
    const rowA = queries.getByRole("treeitem", {
      name: UI.hierarchy.rowLabel("A", "sphere"),
    });
    await user.click(rowA);
    useSelectionStore
      .getState()
      .select({ kind: "object", id: idB }, { toggle: true });
    const groupButton = screen.getByRole("button", {
      name: UI.hierarchy.groupSelection,
    });
    await user.click(groupButton);
    expect(useHistoryStore.getState().history.undo).toHaveLength(1);
    expect(
      useHistoryStore.getState().history.undo[0]?.commands[0]?.type,
    ).toBe("groupObjects");
  });

  it("deletes a subtree and clears selection", async () => {
    const user = userEvent.setup();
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
    const { queries } = renderHierarchy(withChild.data);
    useSelectionStore.getState().select({ kind: "object", id: parentId });
    const del = queries.getByRole("button", {
      name: UI.hierarchy.delete("Parent"),
    });
    await user.click(del);
    expect(useSceneStore.getState().document.objects[parentId]).toBeUndefined();
    expect(useSelectionStore.getState().selection).toBeNull();
  });

  it("selects a light from its hierarchy row", async () => {
    const user = userEvent.setup();
    const document = createDefaultScene();
    const light = Object.values(document.lights).find(
      (entry) => entry.type === "directional",
    );
    expect(light).toBeDefined();
    if (light === undefined) {
      return;
    }
    renderHierarchy(document);
    const row = screen.getByRole("treeitem", {
      name: UI.hierarchy.rowLabel(light.type, UI.hierarchy.lightKind),
    });
    await user.click(row);
    expect(useSelectionStore.getState().selection).toEqual({
      kind: "light",
      id: light.id,
    });
    expect(row).toHaveAttribute("aria-selected", "true");
  });

  it("selects the active camera from its hierarchy row", async () => {
    const user = userEvent.setup();
    const document = createDefaultScene();
    const camera = document.cameras[document.activeCameraId];
    expect(camera).toBeDefined();
    if (camera === undefined) {
      return;
    }
    renderHierarchy(document);
    const row = screen.getByRole("treeitem", {
      name: UI.hierarchy.rowLabel(camera.type, UI.hierarchy.activeCameraKind),
    });
    row.focus();
    await user.keyboard("{Enter}");
    expect(useSelectionStore.getState().selection).toEqual({
      kind: "camera",
      id: camera.id,
    });
    expect(row).toHaveAttribute("aria-selected", "true");
  });
});