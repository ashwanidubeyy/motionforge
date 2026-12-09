import { sampleClip } from "@motionforge/animation";
import type { SceneDocument } from "@motionforge/schema";
import type { ClipPlaybackPort } from "./clip-playback-port.js";
import { applyEvaluatedPose, restoreRestPose } from "./clip-pose.js";
import { restartPlayheadIfAtEnd } from "./playback-restart.js";
import type { SceneHandle } from "./scene-handle.js";

export type AppClipPlaybackState = {
  activeClipId: string | null;
  playing: boolean;
  timeSeconds: number;
};

export function createEmptyAppClipPlaybackState(): AppClipPlaybackState {
  return {
    activeClipId: null,
    playing: false,
    timeSeconds: 0,
  };
}

export type AppClipPlaybackDeps = {
  getHandle: () => SceneHandle | null;
  getDocument: () => SceneDocument | null;
  onFrame: () => void;
};

function applyClipTime(
  state: AppClipPlaybackState,
  deps: AppClipPlaybackDeps,
  clipId: string,
  timeSeconds: number,
): void {
  const handle = deps.getHandle();
  const document = deps.getDocument();
  if (handle === null || document === null) {
    return;
  }
  const clip = document.animations.clips[clipId];
  if (clip === undefined) {
    return;
  }
  state.activeClipId = clipId;
  state.timeSeconds = timeSeconds;
  applyEvaluatedPose(handle, document, sampleClip(clip, timeSeconds));
  deps.onFrame();
}

export function createAppClipPlaybackPort(
  state: AppClipPlaybackState,
  deps: AppClipPlaybackDeps,
): ClipPlaybackPort {
  const clipDuration = (clipId: string): number => {
    const document = deps.getDocument();
    if (document === null) {
      return 0;
    }
    return document.animations.clips[clipId]?.duration ?? 0;
  };

  return {
    playClip: (clipId) => {
      const clip = deps.getDocument()?.animations.clips[clipId];
      const duration = clip?.duration ?? 0;
      const loop = clip?.loop === "repeat" ? "repeat" : "none";
      state.timeSeconds = restartPlayheadIfAtEnd(
        state.activeClipId === clipId ? state.timeSeconds : 0,
        duration,
        loop,
      );
      state.activeClipId = clipId;
      state.playing = true;
      if (clip !== undefined) {
        applyClipTime(state, deps, clipId, state.timeSeconds);
      }
      deps.onFrame();
    },
    pauseClip: (clipId) => {
      if (state.activeClipId !== clipId) {
        return;
      }
      state.playing = false;
      applyClipTime(state, deps, clipId, state.timeSeconds);
    },
    stopClip: (clipId) => {
      if (state.activeClipId !== clipId) {
        return;
      }
      state.playing = false;
      state.timeSeconds = 0;
      state.activeClipId = null;
      const handle = deps.getHandle();
      const document = deps.getDocument();
      if (handle === null || document === null) {
        return;
      }
      const clip = document.animations.clips[clipId];
      const targetIds =
        clip !== undefined
          ? Object.values(clip.tracks).map((track) => track.targetId)
          : Object.keys(document.objects);
      restoreRestPose(handle, document, targetIds);
      deps.onFrame();
    },
    toggleClip: (clipId) => {
      if (state.activeClipId === clipId && state.playing) {
        state.playing = false;
        applyClipTime(state, deps, clipId, state.timeSeconds);
        return;
      }
      state.activeClipId = clipId;
      state.playing = true;
      deps.onFrame();
    },
    setClipTime: (clipId, timeSeconds) => {
      const duration = clipDuration(clipId);
      const clamped = Math.min(Math.max(0, timeSeconds), duration);
      state.playing = false;
      applyClipTime(state, deps, clipId, clamped);
    },
    isClipPlaying: (clipId) => {
      return state.activeClipId === clipId && state.playing;
    },
  };
}

export function advanceAppClipPlayback(
  state: AppClipPlaybackState,
  deps: AppClipPlaybackDeps,
  deltaSeconds: number,
): void {
  if (!state.playing || state.activeClipId === null) {
    return;
  }
  const document = deps.getDocument();
  if (document === null) {
    return;
  }
  const clip = document.animations.clips[state.activeClipId];
  if (clip === undefined) {
    state.playing = false;
    return;
  }
  state.timeSeconds += deltaSeconds;
  if (clip.loop === "none" && state.timeSeconds >= clip.duration) {
    state.timeSeconds = clip.duration;
    state.playing = false;
  }
  applyClipTime(state, deps, state.activeClipId, state.timeSeconds);
}