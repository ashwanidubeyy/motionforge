import { describe, expect, it } from "vitest";
import { centroidOfVertexIndices } from "./mesh-edit-vertex-centroid";

describe("centroidOfVertexIndices", () => {
  it("returns the average of selected vertex positions", () => {
    const positions = [0, 0, 0, 2, 0, 0, 0, 2, 0];
    const centroid = centroidOfVertexIndices(positions, [0, 1]);
    expect(centroid).toEqual({ x: 1, y: 0, z: 0 });
  });
});