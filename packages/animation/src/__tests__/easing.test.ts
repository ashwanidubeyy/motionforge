import { describe, expect, it } from "vitest";
import { applyEasing } from "../easing.js";

describe("applyEasing", () => {
  it("maps linear through 0 and 1", () => {
    expect(applyEasing("linear", 0)).toBe(0);
    expect(applyEasing("linear", 1)).toBe(1);
    expect(applyEasing("linear", 0.5)).toBe(0.5);
  });

  it("maps named eases through segment endpoints", () => {
    const kinds = [
      "easeInQuad",
      "easeOutQuad",
      "easeInOutQuad",
      "easeInCubic",
      "easeOutCubic",
      "easeInOutCubic",
    ] as const;
    for (const kind of kinds) {
      expect(applyEasing(kind, 0)).toBe(0);
      expect(applyEasing(kind, 1)).toBe(1);
    }
  });

  it("hold stays at 0 for interior t", () => {
    expect(applyEasing("hold", 0)).toBe(0);
    expect(applyEasing("hold", 0.5)).toBe(0);
    expect(applyEasing("hold", 1)).toBe(0);
  });
});