import type { BufferGeometry, Mesh, Object3D } from "three";

export function findFirstMesh(objectRoot: Object3D): Mesh | null {
  let found: Mesh | null = null;
  objectRoot.traverse((child) => {
    if (found !== null) {
      return;
    }
    if (
      "isMesh" in child &&
      child.isMesh === true &&
      (child as Mesh).geometry instanceof Object
    ) {
      found = child as Mesh;
    }
  });
  return found;
}

export function vertexCount(geometry: BufferGeometry): number {
  const position = geometry.attributes.position;
  if (position === undefined) {
    return 0;
  }
  return position.count;
}