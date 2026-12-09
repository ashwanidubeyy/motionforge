import { describe, expect, it } from "vitest";
import { alignTargetScalar, distributeTargets } from "./align-math";

describe("alignTargetScalar", () => {
  it("returns min, center, and max", () => {
    expect(alignTargetScalar([0, 4, 2], "min")).toBe(0);
    expect(alignTargetScalar([0, 4, 2], "max")).toBe(4);
    expect(alignTargetScalar([0, 4, 2], "center")).toBe(2);
  });
});

describe("distributeTargets", () => {
  it("spaces values evenly between extremes", () => {
    const targets = distributeTargets([
      { id: "b", value: 2 },
      { id: "a", value: 0 },
      { id: "c", value: 4 },
    ]);
    expect(targets.get("a")).toBe(0);
    expect(targets.get("b")).toBe(2);
    expect(targets.get("c")).toBe(4);
  });
});