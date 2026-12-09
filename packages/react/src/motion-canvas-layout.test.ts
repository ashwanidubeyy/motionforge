import { describe, expect, it } from "vitest";
import {
  motionCanvasGlStyle,
  motionCanvasRootStyle,
} from "./motion-canvas-layout.js";

describe("motion-canvas-layout", () => {
  it("returns full-size root styles when responsive", () => {
    expect(motionCanvasRootStyle(true)).toEqual({
      position: "relative",
      width: "100%",
      height: "100%",
      minWidth: 0,
      minHeight: 0,
      overflow: "hidden",
    });
  });

  it("returns undefined root styles when not responsive", () => {
    expect(motionCanvasRootStyle(false)).toBeUndefined();
  });

  it("returns full-size canvas styles when responsive", () => {
    expect(motionCanvasGlStyle(true)).toEqual({
      display: "block",
      width: "100%",
      height: "100%",
    });
  });
});