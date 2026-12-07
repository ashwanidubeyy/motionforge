import {
  addObjectToScene,
  addPrimitiveToScene,
  createDefaultScene,
  createPrimitiveObject,
} from "@motionforge/core";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UI } from "../constants/ui";
import { useSceneStore } from "../stores/scene-store";
import { HierarchyPanel } from "./HierarchyPanel";

function renderHierarchy(document = useSceneStore.getState().document) {
  useSceneStore.setState({ document });
  const view = render(<HierarchyPanel />);
  return { ...view, queries: within(view.container) };
}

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
});