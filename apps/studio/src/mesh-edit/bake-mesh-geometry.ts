import type { MeshGeometry } from "@motionforge/schema";
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Mesh,
  PlaneGeometry,
} from "three";

export function isBufferMeshGeometry(
  geometry: MeshGeometry,
): geometry is Extract<MeshGeometry, { type: "buffer" }> {
  return geometry.type === "buffer";
}

function readPositionArray(geometry: Mesh["geometry"]): number[] {
  const source = geometry.attributes.position;
  if (source === undefined) {
    return [];
  }
  const array = source.array as Float32Array;
  const positions: number[] = new Array(array.length);
  for (let index = 0; index < array.length; index += 1) {
    positions[index] = array[index] ?? 0;
  }
  return positions;
}

function expandGeometry(geometry: BufferGeometry): MeshGeometry {
  if (geometry.index !== null) {
    const expanded = geometry.toNonIndexed();
    try {
      return { type: "buffer", positions: readPositionArray(expanded) };
    } finally {
      expanded.dispose();
    }
  }
  return { type: "buffer", positions: readPositionArray(geometry) };
}

export function meshGeometryFromMesh(mesh: Mesh): MeshGeometry {
  return expandGeometry(mesh.geometry);
}

export function readExpandedPositionArray(mesh: Mesh): Float32Array {
  const baked = meshGeometryFromMesh(mesh);
  if (baked.type !== "buffer") {
    return new Float32Array(0);
  }
  return new Float32Array(baked.positions);
}

const UNEXPANDED_BOX_VERTEX_COUNT = 24;
const UNEXPANDED_PLANE_VERTEX_COUNT = 4;

export function healUnexpandedBufferGeometry(
  geometry: Extract<MeshGeometry, { type: "buffer" }>,
): MeshGeometry | null {
  const vertexCount = geometry.positions.length / 3;
  let template: BufferGeometry | null = null;
  if (vertexCount === UNEXPANDED_BOX_VERTEX_COUNT) {
    template = new BoxGeometry(1, 1, 1);
  } else if (vertexCount === UNEXPANDED_PLANE_VERTEX_COUNT) {
    template = new PlaneGeometry(1, 1);
  } else {
    return null;
  }
  const indexed = new BufferGeometry();
  indexed.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(geometry.positions), 3),
  );
  if (template.index !== null) {
    indexed.setIndex(template.index.clone());
  }
  template.dispose();
  try {
    return expandGeometry(indexed);
  } finally {
    indexed.dispose();
  }
}