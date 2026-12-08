import { describe, expect, it } from "vitest";
import { hexColorsMatchDocument, normalizeHexColor } from "./hex-color";

describe("hex-color", () => {
  it("normalizes valid hex and compares case-insensitively", () => {
    expect(normalizeHexColor(" #AABBCC ")).toBe("#aabbcc");
    expect(hexColorsMatchDocument("#aabbcc", "#AABBCC")).toBe(true);
    expect(normalizeHexColor("red")).toBeNull();
  });
});