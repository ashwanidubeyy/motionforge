import type { CSSProperties } from "react";

export const MOTION_CANVAS_ROOT_ATTR = "data-motionforge-motion-canvas-root";

export function motionCanvasRootStyle(
  responsive: boolean,
): CSSProperties | undefined {
  if (!responsive) {
    return undefined;
  }
  return {
    position: "relative",
    width: "100%",
    height: "100%",
    minWidth: 0,
    minHeight: 0,
    overflow: "hidden",
  };
}

export function motionCanvasGlStyle(
  responsive: boolean,
): CSSProperties | undefined {
  if (!responsive) {
    return undefined;
  }
  return {
    display: "block",
    width: "100%",
    height: "100%",
  };
}