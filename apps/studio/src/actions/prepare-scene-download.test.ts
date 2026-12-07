import { addPrimitiveToScene, createDefaultScene, serializeScene } from "@motionforge/core";
import { describe, expect, it } from "vitest";
import { prepareSceneDownload } from "./prepare-scene-download";
import { sanitizeSceneFilename } from "./sanitize-scene-filename";

describe("sanitizeSceneFilename", () => {
  it("sanitizes hostile names to safe filename characters", () => {
    expect(sanitizeSceneFilename('<img src=x onerror=alert(1)>')).toBe(
      "img-src-x-onerror-alert-1",
    );
  });

  it("falls back to scene when empty after sanitizing", () => {
    expect(sanitizeSceneFilename("   ")).toBe("scene");
  });
});

describe("prepareSceneDownload", () => {
  it("returns canonical serialized JSON and a .json filename", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "sphere");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const document = {
      ...added.data,
      metadata: { ...added.data.metadata, name: "My Scene" },
    };
    const prepared = prepareSceneDownload(document);
    expect(prepared.ok).toBe(true);
    if (!prepared.ok) {
      return;
    }
    expect(prepared.filename).toBe("My-Scene.json");
    const expected = serializeScene(document);
    expect(expected.ok).toBe(true);
    if (!expected.ok) {
      return;
    }
    expect(prepared.text).toBe(expected.data);
  });
});