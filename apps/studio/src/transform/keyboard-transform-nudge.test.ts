import { describe, expect, it } from "vitest";
import {
  arrowNudgeFromPressedKeys,
  nudgeTransformLocal,
} from "./keyboard-transform-nudge";

describe("arrowNudgeFromPressedKeys", () => {
  it("maps cardinals and diagonals on XZ", () => {
    expect(arrowNudgeFromPressedKeys(new Set(["ArrowRight"]), { altKey: false })).toEqual({
      dx: 1,
      dz: 0,
      dy: 0,
    });
    expect(
      arrowNudgeFromPressedKeys(new Set(["ArrowUp", "ArrowLeft"]), {
        altKey: false,
      }),
    ).toEqual({ dx: -1, dz: 1, dy: 0 });
  });

  it("uses Alt with vertical arrows for Y", () => {
    expect(arrowNudgeFromPressedKeys(new Set(["ArrowUp"]), { altKey: true })).toEqual({
      dx: 0,
      dz: 0,
      dy: 1,
    });
  });
});

describe("nudgeTransformLocal", () => {
  const identity = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  };

  it("translates on XZ and diagonal", () => {
    const nudged = nudgeTransformLocal(
      identity,
      "translate",
      { dx: 1, dz: -1, dy: 0 },
      0.1,
    );
    expect(nudged?.position).toEqual({ x: 0.1, y: 0, z: -0.1 });
  });
});