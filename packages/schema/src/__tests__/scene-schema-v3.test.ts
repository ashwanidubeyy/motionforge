import { describe, expect, it } from "vitest";
import { createEmptyScene } from "../create-empty-scene.js";
import { SCHEMA_VERSION } from "../scene-schema.js";
import { validateSceneDocument } from "../validate.js";

describe("schema current version", () => {
  it("creates empty scenes at SCHEMA_VERSION", () => {
    const document = createEmptyScene({ name: "current" });
    expect(document.schemaVersion).toBe(SCHEMA_VERSION);
    expect(document.animations.clipOrder).toEqual([]);
    expect(validateSceneDocument(document).ok).toBe(true);
  });

  it("rejects future schemaVersion", () => {
    const document = createEmptyScene({ name: "future" });
    const invalid = structuredClone(document) as { schemaVersion: number };
    invalid.schemaVersion = SCHEMA_VERSION + 1;
    expect(validateSceneDocument(invalid).ok).toBe(false);
  });
});