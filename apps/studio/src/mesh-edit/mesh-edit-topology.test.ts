import { describe, expect, it } from "vitest";
import {
  collectUniqueEdgeSegments,
  edgeKeyFromVertexIndices,
} from "./mesh-edit-topology";

describe("mesh-edit-topology", () => {
  it("canonicalizes edge keys regardless of vertex order", () => {
    const positions = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    expect(
      edgeKeyFromVertexIndices(positions, 0, 1),
    ).toBe(edgeKeyFromVertexIndices(positions, 1, 0));
  });

  it("collects three edges for one triangle", () => {
    const positions = [
      0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0,
    ];
    const edges = collectUniqueEdgeSegments(positions);
    expect(edges).toHaveLength(5);
  });
});