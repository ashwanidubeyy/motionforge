import { describe, expect, it } from "vitest";
import { createEmptyScene } from "../create-empty-scene.js";
import { sceneWithPrimitivesFixture } from "../fixtures/index.js";
import { DEFAULT_MATERIAL_ID } from "../material-defaults.js";
import { SCHEMA_VERSION } from "../scene-schema.js";
import { validateSceneDocument } from "../validate.js";
import { validateSceneDocumentV1 } from "../validate-v1.js";

function cloneFixture(): unknown {
  return structuredClone(sceneWithPrimitivesFixture);
}

describe("validateSceneDocument", () => {
  it("accepts the shared primitives fixture as schema v1 only", () => {
    const result = validateSceneDocumentV1(sceneWithPrimitivesFixture);
    expect(result.ok).toBe(true);
  });

  it("accepts createEmptyScene output", () => {
    const scene = createEmptyScene({ name: "New" });
    const result = validateSceneDocument(scene);
    expect(result.ok).toBe(true);
  });

  it("rejects schemaVersion 1 on the v2 validator", () => {
    const result = validateSceneDocument(sceneWithPrimitivesFixture);
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("rejects unsupported schemaVersion on v2", () => {
    const document = cloneFixture() as Record<string, unknown>;
    document.schemaVersion = SCHEMA_VERSION + 1;
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("rejects missing required fields on v1", () => {
    const document = cloneFixture() as Record<string, unknown>;
    delete document.metadata;
    const result = validateSceneDocumentV1(document);
    expect(result.ok).toBe(false);
  });

  it("rejects unknown keys on the root document (v1)", () => {
    const document = cloneFixture() as Record<string, unknown>;
    document.extraField = true;
    const result = validateSceneDocumentV1(document);
    expect(result.ok).toBe(false);
  });

  it("rejects NaN in numeric fields (v1)", () => {
    const document = cloneFixture() as Record<string, unknown>;
    const objects = document.objects as Record<string, Record<string, unknown>>;
    const box = objects["mesh-box"];
    if (box === undefined) {
      throw new Error("fixture missing mesh-box");
    }
    const geometry = box["geometry"] as Record<string, unknown>;
    geometry["width"] = Number.NaN;
    const result = validateSceneDocumentV1(document);
    expect(result.ok).toBe(false);
  });

  it("rejects Infinity in numeric fields (v1)", () => {
    const document = cloneFixture() as Record<string, unknown>;
    const cameras = document.cameras as Record<string, Record<string, unknown>>;
    const camera = cameras["cam-main"];
    if (camera === undefined) {
      throw new Error("fixture missing cam-main");
    }
    camera["fov"] = Number.POSITIVE_INFINITY;
    const result = validateSceneDocumentV1(document);
    expect(result.ok).toBe(false);
  });

  it("rejects zero scale component (v2)", () => {
    const document = structuredClone(createEmptyScene({ name: "scale" }));
    document.objects["mesh-box"] = {
      id: "mesh-box",
      name: "Box",
      type: "mesh",
      parentId: null,
      visible: true,
      materialId: DEFAULT_MATERIAL_ID,
      geometry: { type: "box", width: 1, height: 1, depth: 1 },
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 0, z: 1 },
      },
    };
    document.rootIds = ["mesh-box"];
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
  });

  it("rejects invalid hex color (v1)", () => {
    const document = cloneFixture() as Record<string, unknown>;
    const settings = document.settings as Record<string, unknown>;
    settings.backgroundColor = "#fff";
    const result = validateSceneDocumentV1(document);
    expect(result.ok).toBe(false);
  });

  it("rejects duplicate object ids across entries (v2)", () => {
    const document = structuredClone(createEmptyScene({ name: "dup" }));
    const mesh = {
      id: "mesh-a",
      name: "A",
      type: "mesh" as const,
      parentId: null,
      visible: true,
      materialId: DEFAULT_MATERIAL_ID,
      geometry: { type: "box" as const, width: 1, height: 1, depth: 1 },
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    document.objects["mesh-a"] = mesh;
    document.objects["mesh-copy"] = { ...mesh };
    document.rootIds = ["mesh-a"];
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(
      result.errors.some((issue) => issue.message.includes("Duplicate object id")),
    ).toBe(true);
  });

  it("rejects unknown parentId (v2)", () => {
    const document = structuredClone(createEmptyScene({ name: "parent" }));
    document.objects["mesh-box"] = {
      id: "mesh-box",
      name: "Box",
      type: "mesh",
      parentId: "missing-parent",
      visible: true,
      materialId: DEFAULT_MATERIAL_ID,
      geometry: { type: "box", width: 1, height: 1, depth: 1 },
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
  });

  it("rejects parent cycles (v2)", () => {
    const document = structuredClone(createEmptyScene({ name: "cycle" }));
    const transform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    };
    document.objects["mesh-box"] = {
      id: "mesh-box",
      name: "Box",
      type: "mesh",
      parentId: "mesh-sphere",
      visible: true,
      materialId: DEFAULT_MATERIAL_ID,
      geometry: { type: "box", width: 1, height: 1, depth: 1 },
      transform,
    };
    document.objects["mesh-sphere"] = {
      id: "mesh-sphere",
      name: "Sphere",
      type: "mesh",
      parentId: "mesh-box",
      visible: true,
      materialId: DEFAULT_MATERIAL_ID,
      geometry: { type: "sphere", radius: 0.5 },
      transform,
    };
    document.rootIds = [];
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(
      result.errors.some((issue) => issue.message.includes("cycle")),
    ).toBe(true);
  });

  it("rejects unknown activeCameraId (v2)", () => {
    const document = structuredClone(createEmptyScene({ name: "cam" }));
    document.activeCameraId = "missing-camera";
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
  });

  it("rejects unknown geometry type on v1", () => {
    const document = cloneFixture() as Record<string, unknown>;
    const objects = document.objects as Record<string, Record<string, unknown>>;
    const box = objects["mesh-box"] as Record<string, unknown>;
    box.geometry = {
      type: "torus",
      radius: 1,
    };
    const result = validateSceneDocumentV1(document);
    expect(result.ok).toBe(false);
  });
});