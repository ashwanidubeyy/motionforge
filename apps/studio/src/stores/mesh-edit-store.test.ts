import { beforeEach, describe, expect, it } from "vitest";
import { useMeshEditStore } from "./mesh-edit-store";

describe("useMeshEditStore", () => {
  beforeEach(() => {
    useMeshEditStore.setState({
      active: false,
      objectId: null,
      selectionMode: "vertex",
      selectedVertexIndices: [],
      selectedEdgeKeys: [],
      selectedFaceIndices: [],
      enter: useMeshEditStore.getState().enter,
      exit: useMeshEditStore.getState().exit,
      setSelectionMode: useMeshEditStore.getState().setSelectionMode,
      toggleVertex: useMeshEditStore.getState().toggleVertex,
      toggleEdge: useMeshEditStore.getState().toggleEdge,
      toggleFace: useMeshEditStore.getState().toggleFace,
      clearVertices: useMeshEditStore.getState().clearVertices,
    });
  });

  it("enters and exits mesh edit", () => {
    useMeshEditStore.getState().enter("mesh-a");
    expect(useMeshEditStore.getState().active).toBe(true);
    expect(useMeshEditStore.getState().objectId).toBe("mesh-a");
    useMeshEditStore.getState().exit();
    expect(useMeshEditStore.getState().active).toBe(false);
  });

  it("toggles vertex selection", () => {
    useMeshEditStore.getState().enter("mesh-a");
    useMeshEditStore.getState().toggleVertex(2, false);
    expect(useMeshEditStore.getState().selectedVertexIndices).toEqual([2]);
    useMeshEditStore.getState().toggleVertex(4, true);
    expect(useMeshEditStore.getState().selectedVertexIndices).toEqual([2, 4]);
    useMeshEditStore.getState().toggleVertex(2, true);
    expect(useMeshEditStore.getState().selectedVertexIndices).toEqual([4]);
  });

  it("toggles edge and face selection", () => {
    useMeshEditStore.getState().enter("mesh-a");
    useMeshEditStore.getState().toggleEdge("a|b", false);
    expect(useMeshEditStore.getState().selectedEdgeKeys).toEqual(["a|b"]);
    useMeshEditStore.getState().toggleFace(3, false);
    expect(useMeshEditStore.getState().selectedFaceIndices).toEqual([3]);
  });

  it("clears selection when changing submode", () => {
    useMeshEditStore.getState().enter("mesh-a");
    useMeshEditStore.getState().toggleVertex(1, false);
    useMeshEditStore.getState().setSelectionMode("edge");
    expect(useMeshEditStore.getState().selectionMode).toBe("edge");
    expect(useMeshEditStore.getState().selectedVertexIndices).toEqual([]);
  });
});