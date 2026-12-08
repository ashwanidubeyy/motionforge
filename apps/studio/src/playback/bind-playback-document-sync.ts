import { usePlaybackStore } from "../stores/playback-store";
import { useSceneStore } from "../stores/scene-store";
import { applyPlaybackFrame } from "./apply-playback-frame";
import { getPlaybackLoopTime } from "./playback-loop";
import { schedulePreviewClipAtPlayhead } from "./schedule-preview";
import { ensureActiveClipValid } from "./sync-active-clip";

export function bindPlaybackDocumentSync(): () => void {
  return useSceneStore.subscribe((state, previous) => {
    if (state.document === previous.document) {
      return;
    }
    ensureActiveClipValid();
    const { mode } = usePlaybackStore.getState();
    if (mode === "editing") {
      schedulePreviewClipAtPlayhead();
      return;
    }
    applyPlaybackFrame(getPlaybackLoopTime());
  });
}