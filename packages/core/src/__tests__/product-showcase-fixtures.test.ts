import {
  SCHEMA_VERSION,
  validateSceneDocument,
  validateSceneDocumentV1,
} from "@motionforge/schema";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { deserializeScene, serializeScene } from "../index.js";

const showcaseDir = join(
  fileURLToPath(new URL(".", import.meta.url)),
  "../../../../examples/product-showcase",
);

const HALF_PI = Math.PI / 2;

const EXPECTED_MATERIALS = {
  "material-platform": {
    color: "#2a3350",
    roughness: 0.5,
    metalness: 0.15,
    emissive: "#000000",
    emissiveIntensity: 0,
  },
  "material-car-body": {
    color: "#3a4a7a",
    roughness: 0.4,
    metalness: 0.2,
    emissive: "#000000",
    emissiveIntensity: 0,
  },
  "material-wheel": {
    color: "#15151c",
    roughness: 0.7,
    metalness: 0.1,
    emissive: "#000000",
    emissiveIntensity: 0,
  },
  "material-neon": {
    color: "#176bff",
    roughness: 0.4,
    metalness: 0,
    emissive: "#176bff",
    emissiveIntensity: 2.5,
  },
} as const;

function readShowcaseFile(name: string): string {
  return readFileSync(join(showcaseDir, name), "utf8");
}

describe("product showcase fixtures", () => {
  it("migrates scene.v1-export.json to v2 without dropping scene content", () => {
    const v1Json = readShowcaseFile("scene.v1-export.json");
    const raw = JSON.parse(v1Json) as {
      schemaVersion: number;
      materials?: unknown;
    };
    expect(raw.schemaVersion).toBe(1);
    expect(raw.materials).toBeUndefined();

    const source = validateSceneDocumentV1(JSON.parse(v1Json));
    expect(source.ok).toBe(true);
    if (!source.ok) {
      return;
    }
    for (const object of Object.values(source.data.objects)) {
      expect(["box", "sphere", "plane"]).toContain(object.geometry.type);
    }
    for (const light of Object.values(source.data.lights)) {
      expect(["ambient", "directional"]).toContain(light.type);
    }

    const result = deserializeScene(v1Json);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    const document = result.data;
    expect(document.schemaVersion).toBe(SCHEMA_VERSION);
    expect(document.animations).toBeDefined();
    expect(document.metadata).toEqual(source.data.metadata);
    expect(document.settings.backgroundColor).toBe(
      source.data.settings.backgroundColor,
    );
    expect(document.cameras).toEqual(source.data.cameras);
    expect(document.activeCameraId).toBe(source.data.activeCameraId);
    expect(document.rootIds).toEqual(source.data.rootIds);
    expect(document.assetManifest).toEqual(source.data.assetManifest);
    expect(Object.keys(document.objects).sort()).toEqual(
      Object.keys(source.data.objects).sort(),
    );
    for (const objectId of Object.keys(source.data.objects)) {
      const before = source.data.objects[objectId];
      const after = document.objects[objectId];
      expect(before).toBeDefined();
      expect(after?.type).toBe("mesh");
      if (before === undefined || after?.type !== "mesh") {
        continue;
      }
      expect(after.id).toBe(before.id);
      expect(after.name).toBe(before.name);
      expect(after.visible).toBe(before.visible);
      expect(after.parentId).toBe(before.parentId);
      expect(after.transform).toEqual(before.transform);
      expect(after.geometry).toEqual(before.geometry);
      expect(after.materialId).toBe("material-default");
    }
    expect(document.materials["material-default"]).toBeDefined();
    for (const lightId of Object.keys(source.data.lights)) {
      const before = source.data.lights[lightId];
      const after = document.lights[lightId];
      expect(before).toBeDefined();
      expect(after?.type).toBe(before?.type);
      expect(after?.color).toBe(before?.color);
      expect(after?.intensity).toBe(before?.intensity);
      if (after?.type === "directional") {
        expect(after.position).toEqual({ x: 5, y: 10, z: 7 });
        expect(after.target).toEqual({ x: 0, y: 0, z: 0 });
      }
    }
  });

  it("validates scene.v2-target.json and matches the acceptance palette", () => {
    const v2Json = readShowcaseFile("scene.v2-target.json");
    const loaded = deserializeScene(v2Json);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) {
      return;
    }
    const document = loaded.data;
    expect(document.schemaVersion).toBe(SCHEMA_VERSION);

    for (const [materialId, expected] of Object.entries(EXPECTED_MATERIALS)) {
      const material = document.materials[materialId];
      expect(material).toBeDefined();
      if (material === undefined) {
        continue;
      }
      expect(material.color).toBe(expected.color);
      expect(material.roughness).toBe(expected.roughness);
      expect(material.metalness).toBe(expected.metalness);
      expect(material.emissive).toBe(expected.emissive);
      expect(material.emissiveIntensity).toBe(expected.emissiveIntensity);
    }

    expect(document.objects.platform?.type).toBe("mesh");
    if (document.objects.platform?.type === "mesh") {
      expect(document.objects.platform.materialId).toBe("material-platform");
    }
    expect(document.objects["car-body"]?.type).toBe("mesh");
    if (document.objects["car-body"]?.type === "mesh") {
      expect(document.objects["car-body"].materialId).toBe("material-car-body");
    }
    for (const wheelId of [
      "wheel-front-left",
      "wheel-front-right",
      "wheel-rear-left",
      "wheel-rear-right",
    ]) {
      const wheel = document.objects[wheelId];
      expect(wheel?.type).toBe("mesh");
      if (wheel?.type === "mesh") {
        expect(wheel.materialId).toBe("material-wheel");
        expect(wheel.geometry.type).toBe("cylinder");
        if (wheel.geometry.type === "cylinder") {
          expect(wheel.geometry.heightSegments).toBe(1);
        }
      }
    }
    const ring = document.objects["neon-ring"];
    expect(ring?.type).toBe("mesh");
    if (ring?.type === "mesh") {
      expect(ring.materialId).toBe("material-neon");
      expect(ring.geometry.type).toBe("torus");
      if (ring.geometry.type === "torus") {
        expect(ring.geometry.radialSegments).toBe(12);
        expect(ring.geometry.tubularSegments).toBe(64);
      }
      expect(ring.transform.rotation.x).toBeCloseTo(HALF_PI);
    }

    const key = document.lights["light-key"];
    expect(key?.type).toBe("directional");
    if (key?.type === "directional") {
      expect(key.position).toEqual({ x: 5, y: 10, z: 7 });
      expect(key.target).toEqual({ x: 0, y: 0, z: 0 });
    }
  });

  it("round-trips scene.v2-target.json through serialize and deserialize", () => {
    const v2Json = readShowcaseFile("scene.v2-target.json");
    const first = deserializeScene(v2Json);
    expect(first.ok).toBe(true);
    if (!first.ok) {
      return;
    }
    const serialized = serializeScene(first.data);
    expect(serialized.ok).toBe(true);
    if (!serialized.ok) {
      return;
    }
    const second = deserializeScene(serialized.data);
    expect(second.ok).toBe(true);
    if (!second.ok) {
      return;
    }
    expect(second.data).toEqual(first.data);
  });

  it("rejects raw v1 export on the v2 validator", () => {
    const v1 = JSON.parse(readShowcaseFile("scene.v1-export.json")) as unknown;
    const result = validateSceneDocument(v1);
    expect(result.ok).toBe(false);
  });

  it("opens car.json as the canonical v2 showcase document", () => {
    const carJson = readShowcaseFile("car.json");
    const parsed = JSON.parse(carJson) as { schemaVersion: number };
    expect(parsed.schemaVersion).toBe(2);
    const result = deserializeScene(carJson);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.materials["material-neon"]?.emissiveIntensity).toBe(2.5);
  });
});
