import { describe, expect, it } from "vitest";
import {
  snapScalarToGrid,
  snapScalarToNearestWithinThreshold,
  snapVec3ToGrid,
} from "./snap-transform";

describe("snapVec3ToGrid", () => {
  it("rounds each axis to the nearest cell multiple", () => {
    expect(snapVec3ToGrid({ x: 0.12, y: 0.76, z: -0.24 }, 0.5)).toEqual({
      x: 0,
      y: 1,
      z: 0,
    });
  });

  it("returns the value when cell size is invalid", () => {
    expect(snapScalarToGrid(1.25, 0)).toBe(1.25);
  });

  it("picks the closest target within threshold", () => {
    expect(snapScalarToNearestWithinThreshold(1.9, [0, 2, 5], 0.5)).toBe(2);
    expect(snapScalarToNearestWithinThreshold(1.9, [0, 2, 5], 0.05)).toBe(1.9);
  });
});