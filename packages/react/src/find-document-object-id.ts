import type { Object3D } from "three";

export function findDocumentObjectId(object: Object3D): string | null {
  let current: Object3D | null = object;
  while (current !== null) {
    const value = (current.userData as { motionforgeId?: unknown }).motionforgeId;
    if (typeof value === "string" && value.length > 0) {
      return value;
    }
    current = current.parent;
  }
  return null;
}