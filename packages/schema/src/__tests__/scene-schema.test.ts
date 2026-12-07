import { describe, expect, it } from "vitest";
import { createEmptyScene } from "../create-empty-scene.js";
import { sceneWithPrimitivesFixture } from "../fixtures/index.js";
import { validateSceneDocument } from "../validate.js";

function cloneFixture(): unknown {
  return structuredClone(sceneWithPrimitivesFixture);
}

describe("validateSceneDocument", () => {
  it("accepts the shared primitives fixture with box, sphere, and plane", () => {
    const result = validateSceneDocument(sceneWithPrimitivesFixture);
    expect(result.ok).toBe(true);
  });

  it("accepts createEmptyScene output", () => {
    const scene = createEmptyScene({ name: "New" });
    const result = validateSceneDocument(scene);
    expect(result.ok).toBe(true);
  });

  it("rejects wrong schemaVersion", () => {
    const document = cloneFixture() as Record<string, unknown>;
    document.schemaVersion = 2;
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("rejects missing required fields", () => {
    const document = cloneFixture() as Record<string, unknown>;
    delete document.metadata;
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
  });

  it("rejects unknown keys on the root document", () => {
    const document = cloneFixture() as Record<string, unknown>;
    document.extraField = true;
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
  });

  it("rejects NaN in numeric fields", () => {
    const document = cloneFixture() as Record<string, unknown>;
    const objects = document.objects as Record<string, Record<string, unknown>>;
    const box = objects["mesh-box"];
    if (box === undefined) {
      throw new Error("fixture missing mesh-box");
    }
    const geometry = box["geometry"] as Record<string, unknown>;
    geometry["width"] = Number.NaN;
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
  });

  it("rejects Infinity in numeric fields", () => {
    const document = cloneFixture() as Record<string, unknown>;
    const cameras = document.cameras as Record<string, Record<string, unknown>>;
    const camera = cameras["cam-main"];
    if (camera === undefined) {
      throw new Error("fixture missing cam-main");
    }
    camera["fov"] = Number.POSITIVE_INFINITY;
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
  });

  it("rejects zero scale component", () => {
    const document = cloneFixture() as Record<string, unknown>;
    const objects = document.objects as Record<string, unknown>;
    const box = objects["mesh-box"] as Record<string, unknown>;
    const transform = box.transform as Record<string, unknown>;
    const scale = transform.scale as Record<string, unknown>;
    scale.y = 0;
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
  });

  it("rejects invalid hex color", () => {
    const document = cloneFixture() as Record<string, unknown>;
    const settings = document.settings as Record<string, unknown>;
    settings.backgroundColor = "#fff";
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
  });

  it("rejects duplicate object ids across entries", () => {
    const document = cloneFixture() as Record<string, unknown>;
    const objects = document.objects as Record<string, Record<string, unknown>>;
    const box = objects["mesh-box"];
    if (box === undefined) {
      throw new Error("fixture missing mesh-box");
    }
    objects["mesh-copy"] = structuredClone(box);
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(
      result.errors.some((issue) => issue.message.includes("Duplicate object id")),
    ).toBe(true);
  });

  it("rejects unknown parentId", () => {
    const document = cloneFixture() as Record<string, unknown>;
    const objects = document.objects as Record<string, Record<string, unknown>>;
    const box = objects["mesh-box"];
    if (box === undefined) {
      throw new Error("fixture missing mesh-box");
    }
    box["parentId"] = "missing-parent";
    const rootIds = document.rootIds as string[];
    document.rootIds = rootIds.filter((id) => id !== "mesh-box");
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
  });

  it("rejects parent cycles", () => {
    const document = cloneFixture() as Record<string, unknown>;
    const objects = document.objects as Record<string, unknown>;
    const box = objects["mesh-box"] as Record<string, unknown>;
    const sphere = objects["mesh-sphere"] as Record<string, unknown>;
    box.parentId = "mesh-sphere";
    sphere.parentId = "mesh-box";
    document.rootIds = ["mesh-plane"];
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(
      result.errors.some((issue) => issue.message.includes("cycle")),
    ).toBe(true);
  });

  it("rejects unknown activeCameraId", () => {
    const document = cloneFixture() as Record<string, unknown>;
    document.activeCameraId = "missing-camera";
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
  });

  it("rejects unknown geometry type", () => {
    const document = cloneFixture() as Record<string, unknown>;
    const objects = document.objects as Record<string, Record<string, unknown>>;
    const box = objects["mesh-box"] as Record<string, unknown>;
    box.geometry = {
      type: "torus",
      radius: 1,
    };
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
  });
});