import { canonicalJsonStringify } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";

export function activeCameraSnapshot(document: SceneDocument): string {
  const camera = document.cameras[document.activeCameraId];
  return canonicalJsonStringify({
    activeCameraId: document.activeCameraId,
    camera: camera ?? null,
  });
}