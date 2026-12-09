import { describe, expect, it } from "vitest";
import {
  PLAYBACK_END_EPSILON,
  restartPlayheadIfAtEnd,
} from "../playback-restart.js";

describe("restartPlayheadIfAtEnd", () => {
  it("rewinds to 0 when a once clip finished", () => {
    expect(restartPlayheadIfAtEnd(5, 5, "none")).toBe(0);
    expect(restartPlayheadIfAtEnd(5 - PLAYBACK_END_EPSILON, 5, "none")).toBe(0);
  });

  it("keeps playhead mid-clip", () => {
    expect(restartPlayheadIfAtEnd(2, 5, "none")).toBe(2);
  });
});