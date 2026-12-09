import { describe, expect, it } from "vitest";
import { nudgeBufferGeometryVertices } from "./mesh-edit-vertex-move";

describe("nudgeBufferGeometryVertices", () => {
  it("offsets only selected vertex indices", () => {
    const geometry = {
      type: "buffer" as const,
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    };
    const next = nudgeBufferGeometryVertices(geometry, [1], {
      x: 0.1,
      y: 0.2,
      z: 0.3,
    });
    expect(next).toEqual({
      type: "buffer",
      positions: [0, 0, 0, 1.1, 0.2, 0.3, 0, 1, 0],
    });
  });

  it("nudges coincident vertices together", () => {
    const geometry = {
      type: "buffer" as const,
      positions: [0, 0, 0, 0, 0, 0, 1, 0, 0],
    };
    const next = nudgeBufferGeometryVertices(geometry, [0], {
      x: 0.5,
      y: 0,
      z: 0,
    });
    expect(next?.type).toBe("buffer");
    if (next === null || next.type !== "buffer") {
      return;
    }
    expect(next.positions).toEqual([0.5, 0, 0, 0.5, 0, 0, 1, 0, 0]);
  });

  it("returns null for primitive geometry", () => {
    const box = { type: "box" as const, width: 1, height: 1, depth: 1 };
    expect(
      nudgeBufferGeometryVertices(box, [0], { x: 1, y: 0, z: 0 }),
    ).toBeNull();
  });
});