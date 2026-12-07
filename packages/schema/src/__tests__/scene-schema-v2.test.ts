import { describe, expect, it } from "vitest";
import { DEFAULT_MATERIAL_ID, defaultStandardMaterialRecord } from "../material-defaults.js";
import { validateSceneDocument } from "../validate.js";
import { createEmptyScene } from "../create-empty-scene.js";

function baseDocument(): Record<string, unknown> {
  return structuredClone(createEmptyScene({ name: "v2-test" }));
}

describe("schema v2 validation", () => {
  it("rejects mesh materialId that is not in materials", () => {
    const document = baseDocument();
    const materials = document.materials as Record<string, unknown>;
    expect(materials[DEFAULT_MATERIAL_ID]).toBeDefined();
    const objects = document.objects as Record<string, unknown>;
    objects["mesh-a"] = {
      id: "mesh-a",
      name: "A",
      type: "mesh",
      parentId: null,
      visible: true,
      materialId: "missing-material",
      geometry: { type: "box", width: 1, height: 1, depth: 1 },
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    document.rootIds = ["mesh-a"];
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(
      result.errors.some((issue) => issue.path.includes("materialId")),
    ).toBe(true);
  });

  it("rejects duplicate ids across objects, lights and cameras", () => {
    const document = baseDocument();
    const cameraId = Object.keys(
      (document.cameras as Record<string, unknown>) ?? {},
    )[0];
    expect(cameraId).toBeDefined();
    if (cameraId === undefined) {
      return;
    }
    const objects = document.objects as Record<string, unknown>;
    objects[cameraId] = {
      id: cameraId,
      name: "Collision",
      type: "group",
      parentId: null,
      visible: true,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    document.rootIds = [cameraId];
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(
      result.errors.some((issue) => issue.message.includes("already used")),
    ).toBe(true);
  });

  it("rejects duplicate material record ids", () => {
    const document = baseDocument();
    const materials = document.materials as Record<string, unknown>;
    materials["material-copy"] = {
      ...defaultStandardMaterialRecord,
      name: "Copy",
    };
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(
      result.errors.some((issue) => issue.message.includes("Duplicate material id")),
    ).toBe(true);
  });

  it("rejects cylinder height that is not positive", () => {
    const document = baseDocument();
    const objects = document.objects as Record<string, unknown>;
    objects["cyl"] = {
      id: "cyl",
      name: "Cyl",
      type: "mesh",
      parentId: null,
      visible: true,
      materialId: DEFAULT_MATERIAL_ID,
      geometry: {
        type: "cylinder",
        radiusTop: 1,
        radiusBottom: 1,
        height: 0,
        radialSegments: 8,
        heightSegments: 1,
      },
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    document.rootIds = ["cyl"];
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
  });

  it("accepts cylinder, torus, point light, group, and spot light shapes", () => {
    const document = baseDocument();
    const lights = document.lights as Record<string, unknown>;
    lights["pt"] = {
      id: "pt",
      type: "point",
      color: "#ffffff",
      intensity: 1,
      position: { x: 0, y: 2, z: 0 },
      distance: 0,
      decay: 2,
    };
    lights["sp"] = {
      id: "sp",
      type: "spot",
      color: "#ffffff",
      intensity: 1,
      position: { x: 1, y: 3, z: 1 },
      target: { x: 0, y: 0, z: 0 },
      distance: 0,
      decay: 2,
      angle: 0.5,
      penumbra: 0.2,
    };
    const objects = document.objects as Record<string, unknown>;
    objects["grp"] = {
      id: "grp",
      name: "Group",
      type: "group",
      parentId: null,
      visible: true,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    objects["torus"] = {
      id: "torus",
      name: "Ring",
      type: "mesh",
      parentId: "grp",
      visible: true,
      materialId: DEFAULT_MATERIAL_ID,
      geometry: {
        type: "torus",
        radius: 2,
        tube: 0.1,
        radialSegments: 8,
        tubularSegments: 16,
      },
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    document.rootIds = ["grp"];
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(true);
  });
});