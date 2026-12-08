import { describe, expect, it } from "vitest";
import {
  degreesToRadians,
  formatInspectorNumber,
  parseInspectorNumber,
  radiansToDisplayDegrees,
  rotationDegreesMatchDocument,
} from "./angle-units";

describe("angle-units", () => {
  it("shows torus pitch as 90 degrees without rewriting radians on match", () => {
    const radians = Math.PI / 2;
    expect(radiansToDisplayDegrees(radians)).toBe("90");
    expect(rotationDegreesMatchDocument(90, radians)).toBe(true);
    expect(degreesToRadians(90)).toBeCloseTo(radians, 12);
  });

  it("formats plain numbers and parses finite input", () => {
    expect(formatInspectorNumber(2)).toBe("2");
    expect(parseInspectorNumber("  3.5 ")).toBe(3.5);
    expect(parseInspectorNumber("")).toBeNull();
    expect(parseInspectorNumber("x")).toBeNull();
  });
});