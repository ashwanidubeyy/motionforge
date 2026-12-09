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

export function snapScalarToNearestWithinThreshold(
  value: number,
  targets: number[],
  threshold: number,
): number {
  if (threshold <= 0 || targets.length === 0) {
    return value;
  }
  let best: number | null = null;
  let bestDistance = threshold;
  for (const target of targets) {
    const distance = Math.abs(target - value);
    if (distance > threshold) {
      continue;
    }
    if (best === null || distance < bestDistance) {
      best = target;
      bestDistance = distance;
    }
  }
  return best === null ? value : best;
}