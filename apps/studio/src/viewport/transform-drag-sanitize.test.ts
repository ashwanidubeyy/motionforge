import { describe, expect, it } from "vitest";
import {
  TRANSFORM_SCALE_DRAG_EPSILON,
  clampScaleComponentForDrag,
} from "./transform-drag-sanitize";

describe("clampScaleComponentForDrag", () => {
  it("clamps zero to positive epsilon", () => {
    expect(clampScaleComponentForDrag(0)).toBe(TRANSFORM_SCALE_DRAG_EPSILON);
  });

  it("clamps tiny values preserving sign", () => {
    expect(clampScaleComponentForDrag(0.0001)).toBe(
      TRANSFORM_SCALE_DRAG_EPSILON,
    );
    expect(clampScaleComponentForDrag(-0.0001)).toBe(
      -TRANSFORM_SCALE_DRAG_EPSILON,
    );
  });

  it("clamps negative values away from zero", () => {
    expect(clampScaleComponentForDrag(-0.5)).toBe(-0.5);
    expect(clampScaleComponentForDrag(-0.00001)).toBe(
      -TRANSFORM_SCALE_DRAG_EPSILON,
    );
  });

  it("replaces NaN and Infinity with epsilon", () => {
    expect(clampScaleComponentForDrag(Number.NaN)).toBe(
      TRANSFORM_SCALE_DRAG_EPSILON,
    );
    expect(clampScaleComponentForDrag(Number.POSITIVE_INFINITY)).toBe(
      TRANSFORM_SCALE_DRAG_EPSILON,
    );
  });

  it("leaves valid scales unchanged", () => {
    expect(clampScaleComponentForDrag(2)).toBe(2);
  });
});