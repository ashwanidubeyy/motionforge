import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { deserializeScene } from "../index.js";

const showcaseDir = join(
  fileURLToPath(new URL(".", import.meta.url)),
  "../../../../examples/product-showcase",
);

function readShowcase(name: string): string {
  return readFileSync(join(showcaseDir, name), "utf8");
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("expected an object");
  }
  return value as Record<string, unknown>;
}

function cloneExport(): Record<string, unknown> {
  return structuredClone(
    JSON.parse(readShowcase("scene.v1-export.json")),
  ) as Record<string, unknown>;
}

describe("strict v1 migration rejects documents that are not v1", () => {
  it("rejects invalid-v1-car-draft.json and names the first invalid path", () => {
    const result = deserializeScene(readShowcase("invalid-v1-car-draft.json"));
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(result.errors[0]).toEqual({
      path: "lights.light-blue.type",
      message:
        "Invalid discriminator value. Expected 'ambient' | 'directional'",
    });
  });

  it("rejects a schemaVersion 1 file that contains a cylinder", () => {
    const document = cloneExport();
    const objects = asRecord(document.objects);
    const objectId = Object.keys(objects)[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    const mesh = asRecord(objects[objectId]);
    mesh.geometry = {
      type: "cylinder",
      radiusTop: 1,
      radiusBottom: 1,
      height: 1,
    };
    expect(deserializeScene(JSON.stringify(document)).ok).toBe(false);
  });

  it("rejects a schemaVersion 1 file that contains a torus", () => {
    const document = cloneExport();
    const objects = asRecord(document.objects);
    const objectId = Object.keys(objects)[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    const mesh = asRecord(objects[objectId]);
    mesh.geometry = {
      type: "torus",
      radius: 1,
      tube: 0.2,
      radialSegments: 8,
      tubularSegments: 16,
    };
    expect(deserializeScene(JSON.stringify(document)).ok).toBe(false);
  });

  it("rejects a schemaVersion 1 file that contains a point light", () => {
    const document = cloneExport();
    const lights = asRecord(document.lights);
    const lightId = Object.keys(lights)[0];
    expect(lightId).toBeDefined();
    if (lightId === undefined) {
      return;
    }
    lights[lightId] = {
      id: lightId,
      type: "point",
      color: "#ffffff",
      intensity: 1,
      position: { x: 1, y: 2, z: 3 },
    };
    expect(deserializeScene(JSON.stringify(document)).ok).toBe(false);
  });
});
