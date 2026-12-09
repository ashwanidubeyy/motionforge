import type { MeshGeometry, Vec3 } from "@motionforge/schema";
import { isBufferMeshGeometry } from "./bake-mesh-geometry";
import type { MeshEditSelectionMode } from "./mesh-edit-topology";
import {
  edgeKeyFromVertexIndices,
  triangleCount,
} from "./mesh-edit-topology";
import { expandIndicesByCoincidentPositions } from "./mesh-edit-vertex-move";

export const DEFAULT_EXTRUDE_DISTANCE = 0.25;

function readVertex(positions: readonly number[], vertexIndex: number): Vec3 {
  const base = vertexIndex * 3;
  return {
    x: positions[base] ?? 0,
    y: positions[base + 1] ?? 0,
    z: positions[base + 2] ?? 0,
  };
}

function pushVertex(out: number[], vertex: Vec3): void {
  out.push(vertex.x, vertex.y, vertex.z);
}

function pushTriangleVertices(
  out: number[],
  a: Vec3,
  b: Vec3,
  c: Vec3,
): void {
  pushVertex(out, a);
  pushVertex(out, b);
  pushVertex(out, c);
}

function addScaled(vertex: Vec3, normal: Vec3, distance: number): Vec3 {
  return {
    x: vertex.x + normal.x * distance,
    y: vertex.y + normal.y * distance,
    z: vertex.z + normal.z * distance,
  };
}

function faceNormalFromVertices(a: Vec3, b: Vec3, c: Vec3): Vec3 {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const abz = b.z - a.z;
  const acx = c.x - a.x;
  const acy = c.y - a.y;
  const acz = c.z - a.z;
  const nx = aby * acz - abz * acy;
  const ny = abz * acx - abx * acz;
  const nz = abx * acy - aby * acx;
  const length = Math.hypot(nx, ny, nz);
  if (length === 0) {
    return { x: 0, y: 1, z: 0 };
  }
  return { x: nx / length, y: ny / length, z: nz / length };
}

function triangleVerticesFromFace(
  positions: readonly number[],
  faceIndex: number,
): [Vec3, Vec3, Vec3] | null {
  const vertexBase = faceIndex * 3;
  if (vertexBase + 2 >= positions.length / 3) {
    return null;
  }
  return [
    readVertex(positions, vertexBase),
    readVertex(positions, vertexBase + 1),
    readVertex(positions, vertexBase + 2),
  ];
}

function triangleHasEdgeKey(
  positions: readonly number[],
  faceIndex: number,
  edgeKeys: ReadonlySet<string>,
): boolean {
  const vertexBase = faceIndex * 3;
  const pairs: [number, number][] = [
    [vertexBase, vertexBase + 1],
    [vertexBase + 1, vertexBase + 2],
    [vertexBase + 2, vertexBase],
  ];
  for (const [a, b] of pairs) {
    const key = edgeKeyFromVertexIndices(positions, a, b);
    if (edgeKeys.has(key)) {
      return true;
    }
  }
  return false;
}

function triangleHasSelectedVertex(
  positions: readonly number[],
  faceIndex: number,
  vertexIndices: ReadonlySet<number>,
): boolean {
  const vertexBase = faceIndex * 3;
  for (let corner = 0; corner < 3; corner += 1) {
    if (vertexIndices.has(vertexBase + corner)) {
      return true;
    }
  }
  return false;
}

export function extrudeBufferFaceIndices(
  positions: readonly number[],
  faceIndices: readonly number[],
  distance: number,
): number[] | null {
  if (distance === 0 || faceIndices.length === 0) {
    return null;
  }
  const triCount = triangleCount(positions.length / 3);
  const uniqueFaces = [...new Set(faceIndices)].filter(
    (faceIndex) => faceIndex >= 0 && faceIndex < triCount,
  );
  if (uniqueFaces.length === 0) {
    return null;
  }
  const out = [...positions];
  for (const faceIndex of uniqueFaces) {
    const corners = triangleVerticesFromFace(positions, faceIndex);
    if (corners === null) {
      continue;
    }
    const [p0, p1, p2] = corners;
    const normal = faceNormalFromVertices(p0, p1, p2);
    const q0 = addScaled(p0, normal, distance);
    const q1 = addScaled(p1, normal, distance);
    const q2 = addScaled(p2, normal, distance);
    pushTriangleVertices(out, q0, q1, q2);
    pushTriangleVertices(out, p0, p1, q1);
    pushTriangleVertices(out, p0, q1, q0);
    pushTriangleVertices(out, p1, p2, q2);
    pushTriangleVertices(out, p1, q2, q1);
    pushTriangleVertices(out, p2, p0, q0);
    pushTriangleVertices(out, p2, q0, q2);
  }
  return out;
}

export function deleteBufferFaces(
  positions: readonly number[],
  mode: MeshEditSelectionMode,
  selectedVertexIndices: readonly number[],
  selectedEdgeKeys: readonly string[],
  selectedFaceIndices: readonly number[],
): number[] | null {
  const triCount = triangleCount(positions.length / 3);
  if (triCount === 0) {
    return null;
  }
  const faceDrop = new Set(selectedFaceIndices);
  const edgeDrop = new Set(selectedEdgeKeys);
  const vertexDrop = new Set(
    expandIndicesByCoincidentPositions(positions, selectedVertexIndices),
  );

  let removed = 0;
  const out: number[] = [];
  for (let faceIndex = 0; faceIndex < triCount; faceIndex += 1) {
    let drop = false;
    if (mode === "face") {
      drop = faceDrop.has(faceIndex);
    } else if (mode === "edge") {
      drop = triangleHasEdgeKey(positions, faceIndex, edgeDrop);
    } else {
      drop = triangleHasSelectedVertex(positions, faceIndex, vertexDrop);
    }
    if (drop) {
      removed += 1;
      continue;
    }
    const base = faceIndex * 9;
    for (let channel = 0; channel < 9; channel += 1) {
      out.push(positions[base + channel] ?? 0);
    }
  }
  if (removed === 0) {
    return null;
  }
  if (out.length === 0) {
    return null;
  }
  return out;
}

export function extrudeBufferGeometryFaces(
  geometry: MeshGeometry,
  faceIndices: readonly number[],
  distance: number,
): MeshGeometry | null {
  if (!isBufferMeshGeometry(geometry)) {
    return null;
  }
  const nextPositions = extrudeBufferFaceIndices(
    geometry.positions,
    faceIndices,
    distance,
  );
  if (nextPositions === null) {
    return null;
  }
  return { type: "buffer", positions: nextPositions };
}

export function deleteSelectedBufferGeometry(
  geometry: MeshGeometry,
  mode: MeshEditSelectionMode,
  selectedVertexIndices: readonly number[],
  selectedEdgeKeys: readonly string[],
  selectedFaceIndices: readonly number[],
): MeshGeometry | null {
  if (!isBufferMeshGeometry(geometry)) {
    return null;
  }
  const nextPositions = deleteBufferFaces(
    geometry.positions,
    mode,
    selectedVertexIndices,
    selectedEdgeKeys,
    selectedFaceIndices,
  );
  if (nextPositions === null) {
    return null;
  }
  return { type: "buffer", positions: nextPositions };
}

export function faceCountFromBufferGeometry(geometry: MeshGeometry): number {
  if (!isBufferMeshGeometry(geometry)) {
    return 0;
  }
  return triangleCount(geometry.positions.length / 3);
}