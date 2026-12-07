import type { SceneHandle } from "@motionforge/runtime";

let activeHandle: SceneHandle | null = null;

export function setActiveSceneHandle(handle: SceneHandle | null): void {
  activeHandle = handle;
}

export function getActiveSceneHandle(): SceneHandle | null {
  return activeHandle;
}