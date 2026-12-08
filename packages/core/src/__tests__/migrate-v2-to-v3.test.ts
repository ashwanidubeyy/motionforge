import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SCHEMA_VERSION } from "@motionforge/schema";
import { describe, expect, it } from "vitest";
import { deserializeScene } from "../scene-deserializer.js";

const repoRoot = join(fileURLToPath(new URL(".", import.meta.url)), "../../../..");

describe("migrate v2 to v3", () => {
  it("migrates car.json with empty animations and preserved updatedAt", () => {
    const path = join(repoRoot, "examples/product-showcase/car.json");
    const json = readFileSync(path, "utf8");
    const parsed = JSON.parse(json) as {
      schemaVersion: number;
      metadata: { updatedAt: string };
    };
    expect(parsed.schemaVersion).toBe(2);
    const beforeUpdatedAt = parsed.metadata.updatedAt;
    const result = deserializeScene(json);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.schemaVersion).toBe(SCHEMA_VERSION);
    expect(result.data.metadata.updatedAt).toBe(beforeUpdatedAt);
    expect(result.data.animations.clipOrder).toEqual([]);
  });

  it("chains v1 primitives fixture through v3", () => {
    const path = join(
      repoRoot,
      "packages/schema/src/fixtures/scene-with-primitives.document.json",
    );
    const json = readFileSync(path, "utf8");
    const result = deserializeScene(json);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.schemaVersion).toBe(SCHEMA_VERSION);
    expect(result.data.animations).toBeDefined();
  });
});