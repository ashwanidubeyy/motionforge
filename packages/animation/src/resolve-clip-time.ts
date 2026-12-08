import type { ClipLoopMode } from "@motionforge/schema";

export function resolveClipTime(
  timeSeconds: number,
  duration: number,
  loop: ClipLoopMode,
): number {
  if (!Number.isFinite(timeSeconds) || !Number.isFinite(duration) || duration <= 0) {
    return 0;
  }
  if (loop === "repeat") {
    const wrapped = timeSeconds % duration;
    return wrapped < 0 ? wrapped + duration : wrapped;
  }
  if (timeSeconds < 0) {
    return 0;
  }
  if (timeSeconds > duration) {
    return duration;
  }
  return timeSeconds;
}