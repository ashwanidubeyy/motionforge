import { describe, expect, it } from "vitest";
import { evaluateScrollMap } from "../evaluate-scroll-map.js";

describe("evaluateScrollMap", () => {
  it("maps scroll progress linearly between clip times", () => {
    const time = evaluateScrollMap(0.5, {
      kind: "linearMap",
      scrollSource: "page",
      from: 0,
      to: 1,
      clipStart: 0,
      clipEnd: 4,
    });
    expect(time).toBe(2);
  });

  it("clamps below from and above to", () => {
    const spec = {
      kind: "linearMap" as const,
      scrollSource: "page" as const,
      from: 0.25,
      to: 0.75,
      clipStart: 1,
      clipEnd: 3,
    };
    expect(evaluateScrollMap(0, spec)).toBe(1);
    expect(evaluateScrollMap(1, spec)).toBe(3);
  });
});