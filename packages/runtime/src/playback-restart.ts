export const PLAYBACK_END_EPSILON = 0.02;

export function restartPlayheadIfAtEnd(
  playheadSeconds: number,
  durationSeconds: number,
  loop: "none" | "repeat",
): number {
  if (durationSeconds <= 0 || loop === "repeat") {
    return playheadSeconds;
  }
  if (playheadSeconds >= durationSeconds - PLAYBACK_END_EPSILON) {
    return 0;
  }
  return playheadSeconds;
}