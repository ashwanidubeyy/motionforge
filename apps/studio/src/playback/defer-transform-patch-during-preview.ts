import { usePlaybackStore } from "../stores/playback-store";
import { useSceneStore } from "../stores/scene-store";
import { activeClipHasKeyframes } from "./sync-active-clip";

export function activeClipAnimatesObjectTransform(objectId: string): boolean {
  const { activeClipId, mode } = usePlaybackStore.getState();
  if (mode !== "editing" || activeClipId === null) {
    return false;
  }
  const clip =
    useSceneStore.getState().document.animations.clips[activeClipId];
  if (clip === undefined) {
    return false;
  }
  return Object.values(clip.tracks).some(
    (track) =>
      track.targetId === objectId &&
      (track.property === "position" ||
        track.property === "rotation" ||
        track.property === "scale") &&
      track.keyframes.length > 0,
  );
}

export function deferTransformPatchDuringClipPreview(objectId: string): boolean {
  return activeClipAnimatesObjectTransform(objectId);
}

export function clipPreviewSamplingEnabled(): boolean {
  return (
    usePlaybackStore.getState().mode === "editing" && activeClipHasKeyframes()
  );
}