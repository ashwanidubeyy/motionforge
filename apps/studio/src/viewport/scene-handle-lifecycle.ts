import type { SceneHandle } from "@motionforge/runtime";

/**
 * Owns the single runtime handle whose GPU resources must be disposed on
 * unmount or replace. Installing the same handle reference twice must not
 * dispose it (React effect re-run / StrictMode).
 */
export class SceneHandleLifecycleOwner {
  private cleanupHandle: SceneHandle | null = null;

  installForCleanup(handle: SceneHandle | null): void {
    if (this.cleanupHandle === handle) {
      return;
    }
    this.cleanupHandle?.dispose();
    this.cleanupHandle = handle;
  }

  disposeInstalled(): void {
    this.cleanupHandle?.dispose();
    this.cleanupHandle = null;
  }

  getInstalled(): SceneHandle | null {
    return this.cleanupHandle;
  }
}