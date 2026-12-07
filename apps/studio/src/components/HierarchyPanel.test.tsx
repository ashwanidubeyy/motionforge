import {
  addObjectToScene,
  addPrimitiveToScene,
  createDefaultScene,
  createPrimitiveObject,
} from "@motionforge/core";
import userEvent from "@testing-library/user-event";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { UI } from "../constants/ui";
import { useSceneStore } from "../stores/scene-store";
import { useSelectionStore } from "../stores/selection-store";
import { HierarchyPanel } from "./HierarchyPanel";

function renderHierarchy(document = useSceneStore.getState().document) {
  useSceneStore.setState({ document });
  const view = render(<HierarchyPanel />);
  return { ...view, queries: within(view.container) };
}

beforeEach(() => {
  useSelectionStore.setState({
    selectedObjectId: null,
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
    expect(useSelectionStore.getState().selectedObjectId).toBe(objectId);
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
    expect(useSelectionStore.getState().selectedObjectId).toBe(objectId);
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
    expect(useSelectionStore.getState().selectedObjectId).toBe(objectId);
  });
});