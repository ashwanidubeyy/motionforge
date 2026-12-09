import { describe, expect, it } from "vitest";
import {
  deleteBufferFaces,
  extrudeBufferFaceIndices,
} from "./mesh-edit-buffer-ops";

const singleTriangle = [0, 0, 0, 1, 0, 0, 0, 1, 0];

describe("mesh-edit-buffer-ops", () => {
  it("extrude adds triangles for a selected face", () => {
    const next = extrudeBufferFaceIndices(singleTriangle, [0], 0.5);
    expect(next).not.toBeNull();
    const triCount = (next?.length ?? 0) / 9;
    expect(triCount).toBe(8);
  });

  it("delete removes a selected face", () => {
    const next = deleteBufferFaces(singleTriangle, "face", [], [], [0]);
    expect(next).toBeNull();
  });

  it("delete keeps unrelated faces", () => {
    const twoTriangles = [
      ...singleTriangle,
      0, 0, 0, 1, 1, 0, 1, 0, 0,
    ];
    const next = deleteBufferFaces(twoTriangles, "face", [], [], [0]);
    expect(next).toEqual(twoTriangles.slice(9));
  });

  it("delete removes triangles incident on a vertex", () => {
    const next = deleteBufferFaces(singleTriangle, "vertex", [0], [], []);
    expect(next).toBeNull();
  });
});