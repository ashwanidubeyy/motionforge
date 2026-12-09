import type { MeshGeometry, Vec3 } from "@motionforge/schema";
import { isBufferMeshGeometry } from "./bake-mesh-geometry";
import { COINCIDENT_VERTEX_EPSILON } from "./mesh-edit-topology";

export function expandIndicesByCoincidentPositions(
  positions: readonly number[],
  vertexIndices: readonly number[],
): number[] {
  const selected = new Set(vertexIndices);
  for (const vertexIndex of vertexIndices) {
    const base = vertexIndex * 3;
    if (base + 2 >= positions.length) {
      continue;
    }
    const x = positions[base] ?? 0;
    const y = positions[base + 1] ?? 0;
    const z = positions[base + 2] ?? 0;
    const vertexCount = positions.length / 3;
    for (let index = 0; index < vertexCount; index += 1) {
      if (selected.has(index)) {
        continue;
      }
      const otherBase = index * 3;
      const dx = (positions[otherBase] ?? 0) - x;
      const dy = (positions[otherBase + 1] ?? 0) - y;
      const dz = (positions[otherBase + 2] ?? 0) - z;
      if (Math.hypot(dx, dy, dz) <= COINCIDENT_VERTEX_EPSILON) {
        selected.add(index);
      }
    }
  }
  return [...selected];
}

export function translateBufferPositionsVertices(
  baselinePositions: readonly number[],
  vertexIndices: readonly number[],
  delta: Vec3,
): number[] | null {
  if (vertexIndices.length === 0) {
    return null;
  }
  const positions = [...baselinePositions];
  const indicesToMove = expandIndicesByCoincidentPositions(
    baselinePositions,
    vertexIndices,
  );
  for (const vertexIndex of indicesToMove) {
    const base = vertexIndex * 3;
    if (base + 2 >= positions.length) {
      continue;
    }
    positions[base] = (positions[base] ?? 0) + delta.x;
    positions[base + 1] = (positions[base + 1] ?? 0) + delta.y;
    positions[base + 2] = (positions[base + 2] ?? 0) + delta.z;
  }
  return positions;
}

export function nudgeBufferGeometryVertices(
  geometry: MeshGeometry,
  vertexIndices: readonly number[],
  delta: Vec3,
): MeshGeometry | null {
  if (!isBufferMeshGeometry(geometry)) {
    return null;
  }
  const nextPositions = translateBufferPositionsVertices(
    geometry.positions,
    vertexIndices,
    delta,
  );
  if (nextPositions === null) {
    return null;
  }
  return { type: "buffer", positions: nextPositions };
}