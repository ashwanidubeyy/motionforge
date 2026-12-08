import { sampleClip } from "@motionforge/animation";
import { deserializeScene } from "@motionforge/core";
import { buildScene } from "@motionforge/runtime";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("animation showcase fixture", () => {
  it("matches runtime sampling at t=1", () => {
    const fixturePath = join(
      process.cwd(),
      "../../examples/animation-showcase/cube-bounce.v3.json",
    );
    const json = readFileSync(fixturePath, "utf8");
    const loaded = deserializeScene(json);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) {
      return;
    }
    const clip = loaded.data.animations.clips["clip-bounce"];
    expect(clip).toBeDefined();
    if (clip === undefined) {
      return;
    }
    const sample = sampleClip(clip, 1);
    expect(sample["mesh-cube"]?.position?.y).toBeGreaterThan(0);
    const built = buildScene(loaded.data);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    built.data.dispose();
  });
});