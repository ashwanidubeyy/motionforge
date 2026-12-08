import { usePlaybackStore } from "../stores/playback-store";
import { useSceneStore } from "../stores/scene-store";
import { useTimelineStore } from "../stores/timeline-store";
import { applyPlaybackFrame, restorePlaybackRestPose } from "./apply-playback-frame";
import { activeClipHasKeyframes } from "./sync-active-clip";
import { updatePlayheadDom } from "./playhead-dom";
import { schedulePreviewClipAtPlayhead } from "./schedule-preview";
import {
  getPlaybackLoopTime,
  setPlaybackLoopTime,
  startPlaybackLoop,
  stopPlaybackLoop,
} from "./playback-loop";

const END_EPSILON = 0.02;

function activeClipDuration(): number {
  const { activeClipId } = usePlaybackStore.getState();
  if (activeClipId === null) {
    return 0;
  }
  const clip =
    useSceneStore.getState().document.animations.clips[activeClipId];
  return clip?.duration ?? 0;
}

function restartPlayheadIfAtEnd(
  playhead: number,
  duration: number,
  loop: "none" | "repeat",
): number {
  if (duration <= 0 || loop === "repeat") {
    return playhead;
  }
  if (playhead >= duration - END_EPSILON) {
    return 0;
  }
  return playhead;
}

export function playTransport(): void {
  const { mode, activeClipId } = usePlaybackStore.getState();
  if (activeClipId === null) {
    return;
  }
  if (mode === "playing") {
    return;
  }
  const duration = activeClipDuration();
  const clip =
    useSceneStore.getState().document.animations.clips[activeClipId];
  let playhead = useTimelineStore.getState().playheadSeconds;
  playhead = restartPlayheadIfAtEnd(
    playhead,
    duration,
    clip?.loop === "repeat" ? "repeat" : "none",
  );
  useTimelineStore.getState().setPlayheadSeconds(playhead);
  updatePlayheadDom(playhead, duration);
  setPlaybackLoopTime(playhead);
  usePlaybackStore.getState().setMode("playing");
  startPlaybackLoop();
}

export function pauseTransport(): void {
  const { mode } = usePlaybackStore.getState();
  if (mode !== "playing") {
    return;
  }
  stopPlaybackLoop();
  usePlaybackStore.getState().setMode("paused");
  const time = getPlaybackLoopTime();
  applyPlaybackFrame(time);
  updatePlayheadDom(time, activeClipDuration());
}

export function stopTransport(): void {
  stopPlaybackLoop();
  usePlaybackStore.getState().setMode("editing");
  restorePlaybackRestPose();
  const duration = activeClipDuration();
  const playhead = useTimelineStore.getState().playheadSeconds;
  updatePlayheadDom(playhead, duration);
}

export function previewClipAtPlayhead(): void {
  const { activeClipId } = usePlaybackStore.getState();
  if (activeClipId === null) {
    return;
  }
  const time = useTimelineStore.getState().playheadSeconds;
  if (activeClipHasKeyframes()) {
    applyPlaybackFrame(time);
    return;
  }
  restorePlaybackRestPose();
}

export function scrubTo(seconds: number): void {
  const duration = activeClipDuration();
  const clamped = Math.min(Math.max(0, seconds), duration > 0 ? duration : seconds);
  useTimelineStore.getState().setPlayheadSeconds(clamped);
  updatePlayheadDom(clamped, duration);
  setPlaybackLoopTime(clamped);
  schedulePreviewClipAtPlayhead();
}