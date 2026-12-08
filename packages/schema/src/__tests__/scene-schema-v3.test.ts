import { describe, expect, it } from "vitest";
import { createEmptyScene } from "../create-empty-scene.js";
import { SCHEMA_VERSION } from "../scene-schema.js";
import { validateSceneDocument } from "../validate.js";

describe("schema v3", () => {
  it("creates empty scenes with animations", () => {
    const document = createEmptyScene({ name: "v3" });
    expect(document.schemaVersion).toBe(SCHEMA_VERSION);
    expect(document.animations.clipOrder).toEqual([]);
    expect(validateSceneDocument(document).ok).toBe(true);
  });

  it("rejects schemaVersion 4", () => {
    const document = createEmptyScene({ name: "v4" });
    const invalid = structuredClone(document) as { schemaVersion: number };
    invalid.schemaVersion = 4;
    expect(validateSceneDocument(invalid).ok).toBe(false);
  });
});