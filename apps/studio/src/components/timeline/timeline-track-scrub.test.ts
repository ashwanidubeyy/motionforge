import { describe, expect, it } from "vitest";
import {
  playheadRatioFromTrackPointer,
  playheadSecondsFromTrackPointer,
} from "./timeline-track-scrub";

describe("timeline-track-scrub", () => {
  it("maps pointer x to ratio across the track width", () => {
    const track = document.createElement("div");
    track.getBoundingClientRect = () =>
      ({
        left: 100,
        width: 200,
        top: 0,
        height: 24,
        right: 300,
        bottom: 24,
        x: 100,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;

    expect(playheadRatioFromTrackPointer(track, 100)).toBe(0);
    expect(playheadRatioFromTrackPointer(track, 200)).toBe(0.5);
    expect(playheadRatioFromTrackPointer(track, 300)).toBe(1);
    expect(playheadSecondsFromTrackPointer(track, 200, 10)).toBe(5);
  });
});