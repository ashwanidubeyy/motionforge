export function playheadRatioFromTrackPointer(
  trackElement: HTMLElement,
  clientX: number,
): number {
  const rect = trackElement.getBoundingClientRect();
  if (rect.width <= 0) {
    return 0;
  }
  const ratio = (clientX - rect.left) / rect.width;
  if (ratio < 0) {
    return 0;
  }
  if (ratio > 1) {
    return 1;
  }
  return ratio;
}

export function playheadSecondsFromTrackPointer(
  trackElement: HTMLElement,
  clientX: number,
  duration: number,
): number {
  if (!Number.isFinite(duration) || duration <= 0) {
    return 0;
  }
  return playheadRatioFromTrackPointer(trackElement, clientX) * duration;
}