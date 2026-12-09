import type { Vec3 } from "@motionforge/schema";

export function centroidOfVertexIndices(
  positions: readonly number[],
  vertexIndices: readonly number[],
): Vec3 | null {
  if (vertexIndices.length === 0) {
    return null;
  }
  let x = 0;
  let y = 0;
  let z = 0;
  let counted = 0;
  for (const vertexIndex of vertexIndices) {
    const base = vertexIndex * 3;
    if (base + 2 >= positions.length) {
      continue;
    }
    x += positions[base] ?? 0;
    y += positions[base + 1] ?? 0;
    z += positions[base + 2] ?? 0;
    counted += 1;
  }
  if (counted === 0) {
    return null;
  }
  return { x: x / counted, y: y / counted, z: z / counted };
}