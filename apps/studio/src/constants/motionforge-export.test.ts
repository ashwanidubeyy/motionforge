import { describe, expect, it } from "vitest";
import {
  isMotionforgeExportPath,
  MOTIONFORGE_EXPORT_PATH,
  MOTIONFORGE_EXPORT_PATH_LEGACY,
} from "./motionforge-export";

describe("motionforge export paths", () => {
  it("recognizes current and legacy export URLs", () => {
    expect(MOTIONFORGE_EXPORT_PATH).toBe("/motionforge/export");
    expect(isMotionforgeExportPath("/motionforge/export")).toBe(true);
    expect(isMotionforgeExportPath(MOTIONFORGE_EXPORT_PATH_LEGACY)).toBe(true);
    expect(isMotionforgeExportPath("/api/export")).toBe(false);
  });
});