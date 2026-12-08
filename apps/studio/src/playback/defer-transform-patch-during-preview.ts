import { usePlaybackStore } from "../stores/playback-store";
import { activeClipHasKeyframes } from "./sync-active-clip";

export function deferTransformPatchDuringClipPreview(): boolean {
  return (
    usePlaybackStore.getState().mode === "editing" &&
    activeClipHasKeyframes()
  );
}