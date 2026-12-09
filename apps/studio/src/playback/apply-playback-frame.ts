import { sampleClip } from "@motionforge/animation";
import { applyEvaluatedPose, restoreRestPose } from "@motionforge/runtime";
import { usePlaybackStore } from "../stores/playback-store";
import { useSceneStore } from "../stores/scene-store";
import { useTimelineStore } from "../stores/timeline-store";
import { getActiveSceneHandle } from "../viewport/scene-bridge-registry";
import { refreshSelectionOutline } from "../viewport/selection-outline-registry";
import { updatePlayheadDom } from "./playhead-dom";
import { requestViewportInvalidate } from "./viewport-invalidate-registry";

export function applyPlaybackFrame(timeSeconds: number): void {
  const { activeClipId } = usePlaybackStore.getState();
  const document = useSceneStore.getState().document;
  if (activeClipId === null) {
    return;
  }
  const clip = document.animations.clips[activeClipId];
  const handle = getActiveSceneHandle();
  if (clip === undefined || handle === null) {
    return;
  }
  const sample = sampleClip(clip, timeSeconds);
  applyEvaluatedPose(handle, document, sample);
  refreshSelectionOutline();
  useTimelineStore.getState().setPlayheadSeconds(timeSeconds);
  updatePlayheadDom(timeSeconds, clip.duration);
  requestViewportInvalidate();
}

export function restorePlaybackRestPose(): void {
  const document = useSceneStore.getState().document;
  const handle = getActiveSceneHandle();
  if (handle === null) {
    return;
  }
  restoreRestPose(handle, document, Object.keys(document.objects));
  refreshSelectionOutline();
  requestViewportInvalidate();
}