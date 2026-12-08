import type { AnimationClip } from "@motionforge/schema";
import { describe, expect, it } from "vitest";
import { resolveClipTime } from "../resolve-clip-time.js";
import { sampleClip } from "../sample-clip.js";

function makeClip(partial: Partial<AnimationClip>): AnimationClip {
  return {
    id: "clip-1",
    name: "Clip",
    duration: 2,
    loop: "none",
    tracks: {},
    ...partial,
  };
}

describe("resolveClipTime", () => {
  it("wraps repeat into [0, duration)", () => {
    expect(resolveClipTime(2.5, 2, "repeat")).toBeCloseTo(0.5);
    expect(resolveClipTime(-0.5, 2, "repeat")).toBeCloseTo(1.5);
  });

  it("clamps none mode", () => {
    expect(resolveClipTime(-1, 2, "none")).toBe(0);
    expect(resolveClipTime(3, 2, "none")).toBe(2);
  });
});

describe("sampleClip", () => {
  it("holds before first and after last keyframe", () => {
    const clip = makeClip({
      tracks: {
        track: {
          id: "track",
          targetId: "mesh",
          property: "position",
          keyframes: [
            {
              id: "k0",
              time: 1,
              value: { x: 0, y: 0, z: 0 },
              easing: "linear",
            },
            {
              id: "k1",
              time: 2,
              value: { x: 10, y: 0, z: 0 },
              easing: "linear",
            },
          ],
        },
      },
    });
    expect(sampleClip(clip, 0).mesh?.position).toEqual({ x: 0, y: 0, z: 0 });
    expect(sampleClip(clip, 3).mesh?.position).toEqual({ x: 10, y: 0, z: 0 });
  });

  it("linearly interpolates at midpoint", () => {
    const clip = makeClip({
      tracks: {
        track: {
          id: "track",
          targetId: "mesh",
          property: "position",
          keyframes: [
            {
              id: "k0",
              time: 0,
              value: { x: 0, y: 0, z: 0 },
              easing: "linear",
            },
            {
              id: "k1",
              time: 2,
              value: { x: 4, y: 0, z: 0 },
              easing: "linear",
            },
          ],
        },
      },
    });
    expect(sampleClip(clip, 1).mesh?.position?.x).toBeCloseTo(2);
  });

  it("omits unkeyed targets", () => {
    const clip = makeClip({ tracks: {} });
    expect(sampleClip(clip, 0)).toEqual({});
  });

  it("samples two targets independently", () => {
    const clip = makeClip({
      tracks: {
        a: {
          id: "a",
          targetId: "left",
          property: "position",
          keyframes: [
            {
              id: "k0",
              time: 0,
              value: { x: 1, y: 0, z: 0 },
              easing: "hold",
            },
          ],
        },
        b: {
          id: "b",
          targetId: "right",
          property: "position",
          keyframes: [
            {
              id: "k1",
              time: 0,
              value: { x: 9, y: 0, z: 0 },
              easing: "hold",
            },
          ],
        },
      },
    });
    const pose = sampleClip(clip, 0);
    expect(pose.left?.position?.x).toBe(1);
    expect(pose.right?.position?.x).toBe(9);
  });

  it("handles a single keyframe track", () => {
    const clip = makeClip({
      tracks: {
        track: {
          id: "track",
          targetId: "mesh",
          property: "scale",
          keyframes: [
            {
              id: "k0",
              time: 0,
              value: { x: 2, y: 2, z: 2 },
              easing: "linear",
            },
          ],
        },
      },
    });
    expect(sampleClip(clip, 5).mesh?.scale).toEqual({ x: 2, y: 2, z: 2 });
  });
});