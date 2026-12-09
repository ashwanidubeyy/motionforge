export const COINCIDENT_VERTEX_EPSILON = 1e-5;

export type MeshEditSelectionMode = "vertex" | "edge" | "face";

export function positionKeyForVertex(
  positions: readonly number[],
  vertexIndex: number,
): string {
  const base = vertexIndex * 3;
  const quantize = (value: number): number =>
    Math.round(value / COINCIDENT_VERTEX_EPSILON);
  const x = positions[base] ?? 0;
  const y = positions[base + 1] ?? 0;
  const z = positions[base + 2] ?? 0;
  return `${quantize(x)},${quantize(y)},${quantize(z)}`;
}

export function edgeKeyFromVertexIndices(
  positions: readonly number[],
  vertexIndexA: number,
  vertexIndexB: number,
): string {
  const keyA = positionKeyForVertex(positions, vertexIndexA);
  const keyB = positionKeyForVertex(positions, vertexIndexB);
  return keyA < keyB ? `${keyA}|${keyB}` : `${keyB}|${keyA}`;
}

export type MeshEditEdgeSegment = {
  key: string;
  vertexIndexA: number;
  vertexIndexB: number;
};

export function triangleCount(vertexCount: number): number {
  return Math.floor(vertexCount / 3);
}

export function collectUniqueEdgeSegments(
  positions: readonly number[],
): MeshEditEdgeSegment[] {
  const vertexCount = positions.length / 3;
  const seen = new Set<string>();
  const segments: MeshEditEdgeSegment[] = [];
  const triCount = triangleCount(vertexCount);
  for (let faceIndex = 0; faceIndex < triCount; faceIndex += 1) {
    const a = faceIndex * 3;
    const b = a + 1;
    const c = a + 2;
    const pairs: [number, number][] = [
      [a, b],
      [b, c],
      [c, a],
    ];
    for (const [vertexIndexA, vertexIndexB] of pairs) {
      const key = edgeKeyFromVertexIndices(
        positions,
        vertexIndexA,
        vertexIndexB,
      );
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      segments.push({ key, vertexIndexA, vertexIndexB });
    }
  }
  return segments;
}

export function faceIndexFromRaycastFaceIndex(faceIndex: number | null | undefined): number | null {
  if (faceIndex === null || faceIndex === undefined || faceIndex < 0) {
    return null;
  }
  return faceIndex;
}