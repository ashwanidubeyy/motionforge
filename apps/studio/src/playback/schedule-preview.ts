import { previewClipAtPlayhead } from "./playback-controller";

let previewFrameId = 0;

export function schedulePreviewClipAtPlayhead(): void {
  if (previewFrameId !== 0) {
    cancelAnimationFrame(previewFrameId);
  }
  previewFrameId = requestAnimationFrame(() => {
    previewFrameId = 0;
    previewClipAtPlayhead();
  });
}