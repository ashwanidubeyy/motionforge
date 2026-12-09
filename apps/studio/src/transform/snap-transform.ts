import type { Vec3 } from "@motionforge/schema";

export function snapScalarToGrid(value: number, cellSize: number): number {
  if (cellSize <= 0) {
    return value;
  }
  const snapped = Math.round(value / cellSize) * cellSize;
  return snapped === 0 ? 0 : snapped;
}

export function snapVec3ToGrid(vector: Vec3, cellSize: number): Vec3 {
  return {
    x: snapScalarToGrid(vector.x, cellSize),
    y: snapScalarToGrid(vector.y, cellSize),
    z: snapScalarToGrid(vector.z, cellSize),
  };
}