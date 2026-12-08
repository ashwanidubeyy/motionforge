import { usePlaybackStore } from "../stores/playback-store";
import { useSceneStore } from "../stores/scene-store";
import { useTimelineStore } from "../stores/timeline-store";
import { applyPlaybackFrame } from "./apply-playback-frame";

type ActiveLoop = {
  frameId: number;
  lastTimestamp: number;
  currentTime: number;
};

let activeLoop: ActiveLoop | null = null;

function readActiveClipDuration(): number {
  const { activeClipId } = usePlaybackStore.getState();
  if (activeClipId === null) {
    return 0;
  }
  const clip = useSceneStore.getState().document.animations.clips[activeClipId];
  return clip?.duration ?? 0;
}

function tick(timestamp: number): void {
  if (activeLoop === null) {
    return;
  }
  const deltaSeconds = (timestamp - activeLoop.lastTimestamp) / 1000;
  activeLoop.lastTimestamp = timestamp;
  const speed = usePlaybackStore.getState().speed;
  activeLoop.currentTime += deltaSeconds * speed;

  const { activeClipId } = usePlaybackStore.getState();
  const document = useSceneStore.getState().document;
  const clip =
    activeClipId === null ? undefined : document.animations.clips[activeClipId];
  if (clip !== undefined && clip.loop === "none") {
    if (activeLoop.currentTime >= clip.duration) {
      activeLoop.currentTime = clip.duration;
      applyPlaybackFrame(activeLoop.currentTime);
      stopPlaybackLoop();
      usePlaybackStore.getState().setMode("paused");
      return;
    }
  }

  applyPlaybackFrame(activeLoop.currentTime);
  activeLoop.frameId = requestAnimationFrame(tick);
}

export function getPlaybackLoopTime(): number {
  return activeLoop?.currentTime ?? useTimelineStore.getState().playheadSeconds;
}

export function setPlaybackLoopTime(seconds: number): void {
  if (activeLoop !== null) {
    activeLoop.currentTime = seconds;
  }
}

export function startPlaybackLoop(): void {
  stopPlaybackLoop();
  const startTime = useTimelineStore.getState().playheadSeconds;
  activeLoop = {
    frameId: 0,
    lastTimestamp: 0,
    currentTime: startTime,
  };
  applyPlaybackFrame(startTime);
  activeLoop.frameId = requestAnimationFrame((timestamp) => {
    if (activeLoop === null) {
      return;
    }
    activeLoop.lastTimestamp = timestamp;
    applyPlaybackFrame(activeLoop.currentTime);
    activeLoop.frameId = requestAnimationFrame(tick);
  });
}

export function stopPlaybackLoop(): void {
  if (activeLoop === null) {
    return;
  }
  cancelAnimationFrame(activeLoop.frameId);
  useTimelineStore.getState().setPlayheadSeconds(activeLoop.currentTime);
  activeLoop = null;
}

export function syncPlayheadFromStore(): void {
  const duration = readActiveClipDuration();
  const time = getPlaybackLoopTime();
  applyPlaybackFrame(time);
  useTimelineStore.getState().setPlayheadSeconds(time);
  if (duration > 0) {
    return;
  }
}