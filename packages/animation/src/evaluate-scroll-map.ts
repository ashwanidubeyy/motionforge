import type { ClipTimeLinearMap } from "@motionforge/schema";

export function evaluateScrollMap(
  progress: number,
  spec: ClipTimeLinearMap,
): number {
  const span = spec.to - spec.from;
  const normalized =
    span === 0
      ? progress >= spec.to
        ? 1
        : 0
      : (progress - spec.from) / span;
  const clamped = Math.min(1, Math.max(0, normalized));
  return spec.clipStart + clamped * (spec.clipEnd - spec.clipStart);
}