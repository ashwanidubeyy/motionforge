import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { SCHEMA_VERSION } from "@motionforge/schema";
import { deserializeScene } from "../scene-deserializer.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

describe("migrate v3 to v4", () => {
  it("adds default v4 blocks without changing animation content", () => {
    const fixturePath = join(
      __dirname,
      "../../../../examples/animation-showcase/cube-bounce.v3.json",
    );
    const before = JSON.parse(readFileSync(fixturePath, "utf8")) as {
      metadata: { updatedAt: string };
      animations: { clipOrder: string[] };
    };
    const result = deserializeScene(readFileSync(fixturePath, "utf8"));
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.schemaVersion).toBe(SCHEMA_VERSION);
    expect(result.data.metadata.updatedAt).toBe(before.metadata.updatedAt);
    expect(result.data.interactions.ruleOrder).toEqual([]);
    expect(result.data.physics.enabled).toBe(false);
    expect(result.data.animations.clipOrder).toEqual(before.animations.clipOrder);
  });
});