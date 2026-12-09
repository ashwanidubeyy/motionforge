import type { CoreResult } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { useViewportFeedbackStore } from "../stores/viewport-feedback-store";

export function reportSceneActionError(
  result: CoreResult<SceneDocument>,
): result is { ok: true; data: SceneDocument } {
  if (result.ok) {
    return true;
  }
  const message =
    result.errors[0]?.message ?? "That edit could not be applied";
  useViewportFeedbackStore.getState().showMessage(message);
  return false;
}