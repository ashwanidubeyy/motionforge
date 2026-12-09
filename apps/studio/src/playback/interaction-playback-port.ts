import {
  restartPlayheadIfAtEnd,
  type ClipPlaybackPort,
} from "@motionforge/runtime";
import { sampleClip } from "@motionforge/animation";
import { applyEvaluatedPose, restoreRestPose } from "@motionforge/runtime";
import { usePlaybackStore } from "../stores/playback-store";
import { useSceneStore } from "../stores/scene-store";
import { getActiveSceneHandle } from "../viewport/scene-bridge-registry";
import {
  getPlaybackLoopTime,
  setPlaybackLoopTime,
  startPlaybackLoop,
  stopPlaybackLoop,
} from "./playback-loop";
import { updatePlayheadDom } from "./playhead-dom";
import { useTimelineStore } from "../stores/timeline-store";

function clipDuration(clipId: string): number {
  const clip =
    useSceneStore.getState().document.animations.clips[clipId];
  return clip?.duration ?? 0;
}

function applyClipTime(clipId: string, timeSeconds: number): void {
  const handle = getActiveSceneHandle();
  const document = useSceneStore.getState().document;
  if (handle === null) {
    return;
  }
  const clip = document.animations.clips[clipId];
  if (clip === undefined) {
    return;
  }
  const sample = sampleClip(clip, timeSeconds);
  applyEvaluatedPose(handle, document, sample);
  usePlaybackStore.getState().setActiveClipId(clipId);
  useTimelineStore.getState().setPlayheadSeconds(timeSeconds);
  updatePlayheadDom(timeSeconds, clip.duration);
  setPlaybackLoopTime(timeSeconds);
}

export const studioInteractionPlaybackPort: ClipPlaybackPort = {
  playClip: (clipId) => {
    const clip = useSceneStore.getState().document.animations.clips[clipId];
    const duration = clip?.duration ?? 0;
    const loop = clip?.loop === "repeat" ? "repeat" : "none";
    let playhead = useTimelineStore.getState().playheadSeconds;
    playhead = restartPlayheadIfAtEnd(playhead, duration, loop);
    useTimelineStore.getState().setPlayheadSeconds(playhead);
    updatePlayheadDom(playhead, duration);
    setPlaybackLoopTime(playhead);
    usePlaybackStore.getState().setActiveClipId(clipId);
    usePlaybackStore.getState().setMode("playing");
    startPlaybackLoop();
  },
  pauseClip: (clipId) => {
    if (usePlaybackStore.getState().activeClipId === clipId) {
      stopPlaybackLoop();
      usePlaybackStore.getState().setMode("paused");
      applyClipTime(clipId, getPlaybackLoopTime());
    }
  },
  stopClip: (clipId) => {
    if (usePlaybackStore.getState().activeClipId !== clipId) {
      return;
    }
    stopPlaybackLoop();
    usePlaybackStore.getState().setMode("editing");
    const handle = getActiveSceneHandle();
    const document = useSceneStore.getState().document;
    if (handle !== null) {
      const ids = Object.keys(document.animations.clips[clipId]?.tracks ?? {}).length > 0
        ? Object.values(document.animations.clips[clipId]?.tracks ?? {}).map(
            (track) => track.targetId,
          )
        : Object.keys(document.objects);
      restoreRestPose(handle, document, ids);
    }
  },
  toggleClip: (clipId) => {
    const store = usePlaybackStore.getState();
    if (store.activeClipId === clipId && store.mode === "playing") {
      studioInteractionPlaybackPort.pauseClip(clipId);
      return;
    }
    studioInteractionPlaybackPort.playClip(clipId);
  },
  setClipTime: (clipId, timeSeconds) => {
    const duration = clipDuration(clipId);
    const clamped = Math.min(Math.max(0, timeSeconds), duration);
    stopPlaybackLoop();
    usePlaybackStore.getState().setMode("paused");
    applyClipTime(clipId, clamped);
  },
  isClipPlaying: (clipId) => {
    const store = usePlaybackStore.getState();
    return store.activeClipId === clipId && store.mode === "playing";
  },
};