import type { SceneObject } from "@motionforge/schema";

export function objectIsLocked(object: SceneObject): boolean {
  return object.locked === true;
}