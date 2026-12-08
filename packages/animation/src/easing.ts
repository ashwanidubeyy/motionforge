import type { EasingKind } from "@motionforge/schema";

export function clampUnit(t: number): number {
  if (t <= 0) {
    return 0;
  }
  if (t >= 1) {
    return 1;
  }
  return t;
}

function easeInQuad(t: number): number {
  return t * t;
}

function easeOutQuad(t: number): number {
  return t * (2 - t);
}

function easeInOutQuad(t: number): number {
  if (t < 0.5) {
    return 2 * t * t;
  }
  return -1 + (4 - 2 * t) * t;
}

function easeInCubic(t: number): number {
  return t * t * t;
}

function easeOutCubic(t: number): number {
  const shifted = t - 1;
  return shifted * shifted * shifted + 1;
}

function easeInOutCubic(t: number): number {
  if (t < 0.5) {
    return 4 * t * t * t;
  }
  const shifted = 2 * t - 2;
  return 0.5 * shifted * shifted * shifted + 1;
}

export function applyEasing(kind: EasingKind, t: number): number {
  const clamped = clampUnit(t);
  switch (kind) {
    case "linear":
      return clamped;
    case "easeInQuad":
      return easeInQuad(clamped);
    case "easeOutQuad":
      return easeOutQuad(clamped);
    case "easeInOutQuad":
      return easeInOutQuad(clamped);
    case "easeInCubic":
      return easeInCubic(clamped);
    case "easeOutCubic":
      return easeOutCubic(clamped);
    case "easeInOutCubic":
      return easeInOutCubic(clamped);
    case "hold":
      return 0;
    default: {
      const unreachable: never = kind;
      return unreachable;
    }
  }
}