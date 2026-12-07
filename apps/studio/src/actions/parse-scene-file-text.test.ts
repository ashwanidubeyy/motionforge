import {
  addPrimitiveToScene,
  createDefaultScene,
  serializeScene,
} from "@motionforge/core";
import { SCHEMA_VERSION } from "@motionforge/schema";
import { describe, expect, it } from "vitest";
import { SCENE_FILE_MAX_BYTES } from "./scene-file-constants";
import { parseSceneFileText } from "./parse-scene-file-text";

function baseFileParams(text: string) {
  return {
    text,
    byteLength: text.length,
    mimeType: "application/json",
    fileName: "scene.json",
  };
}

describe("parseSceneFileText", () => {
  it("loads a valid serialized document", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const serialized = serializeScene(added.data);
    expect(serialized.ok).toBe(true);
    if (!serialized.ok) {
      return;
    }
    const parsed = parseSceneFileText(baseFileParams(serialized.data));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }
    expect(parsed.document.rootIds.length).toBe(added.data.rootIds.length);
  });

  it("rejects invalid JSON syntax", () => {
    const parsed = parseSceneFileText(baseFileParams("{ not json"));
    expect(parsed.ok).toBe(false);
  });

  it("rejects empty files", () => {
    const parsed = parseSceneFileText(baseFileParams("   "));
    expect(parsed.ok).toBe(false);
  });

  it("rejects wrong schemaVersion", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "sphere");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const serialized = serializeScene(added.data);
    expect(serialized.ok).toBe(true);
    if (!serialized.ok) {
      return;
    }
    const object = JSON.parse(serialized.data) as Record<string, unknown>;
    object.schemaVersion = SCHEMA_VERSION + 99;
    const parsed = parseSceneFileText(
      baseFileParams(JSON.stringify(object)),
    );
    expect(parsed.ok).toBe(false);
  });

  it("rejects unknown top-level keys", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "sphere");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const serialized = serializeScene(added.data);
    expect(serialized.ok).toBe(true);
    if (!serialized.ok) {
      return;
    }
    const object = JSON.parse(serialized.data) as Record<string, unknown>;
    object.unexpectedKey = true;
    const parsed = parseSceneFileText(
      baseFileParams(JSON.stringify(object)),
    );
    expect(parsed.ok).toBe(false);
  });

  it("rejects oversized files", () => {
    const parsed = parseSceneFileText({
      text: "{}",
      byteLength: SCENE_FILE_MAX_BYTES + 1,
      mimeType: "application/json",
      fileName: "scene.json",
    });
    expect(parsed.ok).toBe(false);
  });

  it("rejects non-json file types by name and mime", () => {
    const parsed = parseSceneFileText({
      text: "hello",
      byteLength: 5,
      mimeType: "text/plain",
      fileName: "scene.txt",
    });
    expect(parsed.ok).toBe(false);
  });
});