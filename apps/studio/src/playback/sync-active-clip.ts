import { usePlaybackStore } from "../stores/playback-store";
import { useSceneStore } from "../stores/scene-store";

export function ensureActiveClipValid(): void {
  const document = useSceneStore.getState().document;
  const { activeClipId } = usePlaybackStore.getState();
  if (
    activeClipId !== null &&
    document.animations.clips[activeClipId] !== undefined
  ) {
    return;
  }
  const next = document.animations.clipOrder[0] ?? null;
  usePlaybackStore.getState().setActiveClipId(next);
}

export function activeClipHasTracks(): boolean {
  const { activeClipId } = usePlaybackStore.getState();
  if (activeClipId === null) {
    return false;
  }
  const clip = useSceneStore.getState().document.animations.clips[activeClipId];
  if (clip === undefined) {
    return false;
  }
  return Object.keys(clip.tracks).length > 0;
}

export function activeClipHasKeyframes(): boolean {
  const { activeClipId } = usePlaybackStore.getState();
  if (activeClipId === null) {
    return false;
  }
  const clip = useSceneStore.getState().document.animations.clips[activeClipId];
  if (clip === undefined) {
    return false;
  }
  return Object.values(clip.tracks).some((track) => track.keyframes.length > 0);
}