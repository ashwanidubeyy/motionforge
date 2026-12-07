import { createDefaultScene } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { applyDocumentReplace } from "./scene-document-write";

export function resetSceneWithConfirmation(document: SceneDocument): boolean {
  const hasObjects = document.rootIds.length > 0;
  if (hasObjects) {
    const confirmed = window.confirm(
      "Discard the current scene and start a new one? This cannot be undone.",
    );
    if (!confirmed) {
      return false;
    }
  }
  applyDocumentReplace(createDefaultScene());
  return true;
}