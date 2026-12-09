import { beforeEach, describe, expect, it } from "vitest";
import { useMeshEditStore } from "./mesh-edit-store";

describe("useMeshEditStore", () => {
  beforeEach(() => {
    useMeshEditStore.setState({
      active: false,
      objectId: null,
      selectedVertexIndices: [],
      enter: useMeshEditStore.getState().enter,
      exit: useMeshEditStore.getState().exit,
      toggleVertex: useMeshEditStore.getState().toggleVertex,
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
});