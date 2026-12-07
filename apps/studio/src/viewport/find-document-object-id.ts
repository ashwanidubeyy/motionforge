import type { Object3D } from "three";

const MOTIONFORGE_ID_KEY = "motionforgeId";

export function findDocumentObjectId(object: Object3D): string | null {
  let current: Object3D | null = object;
  while (current !== null) {
    const raw: unknown = current.userData[MOTIONFORGE_ID_KEY];
    if (typeof raw === "string") {
      return raw;
    }
    current = current.parent;
  }
  return null;
}