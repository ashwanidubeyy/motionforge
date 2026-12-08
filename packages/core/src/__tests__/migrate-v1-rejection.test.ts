import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { deserializeScene } from "../index.js";

const v1Path = join(
  fileURLToPath(new URL(".", import.meta.url)),
  "../../../../examples/product-showcase/scene.v1-export.json",
);

function loadV1(): Record<string, unknown> {
  return JSON.parse(readFileSync(v1Path, "utf8")) as Record<string, unknown>;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("expected an object");
  }
  return value as Record<string, unknown>;
}

describe("loose v1 migration still rejects invalid documents", () => {
  it("rejects a schemaVersion 1 cylinder with a non-positive height", () => {
    const document = loadV1();
    const platform = asRecord(asRecord(document.objects).platform);
    const geometry = asRecord(platform.geometry);
    geometry.height = -1;
    expect(deserializeScene(JSON.stringify(document)).ok).toBe(false);
  });

  it("rejects a schemaVersion 1 torus with a non-positive tube", () => {
    const document = loadV1();
    const ring = asRecord(asRecord(document.objects)["neon-ring"]);
    const geometry = asRecord(ring.geometry);
    geometry.tube = 0;
    expect(deserializeScene(JSON.stringify(document)).ok).toBe(false);
  });

  it("rejects a schemaVersion 1 point light with a non-hex color", () => {
    const document = loadV1();
    const light = asRecord(asRecord(document.lights)["light-blue"]);
    light.color = "blue";
    expect(deserializeScene(JSON.stringify(document)).ok).toBe(false);
  });

  it("rejects a schemaVersion 1 mesh whose geometry type is unknown", () => {
    const document = loadV1();
    const body = asRecord(asRecord(document.objects)["car-body"]);
    body.geometry = { type: "cone", radius: 1, height: 1 };
    expect(deserializeScene(JSON.stringify(document)).ok).toBe(false);
  });

  it("rejects a schemaVersion 1 light type that is not ambient, directional, point, or spot", () => {
    const document = loadV1();
    const lights = asRecord(document.lights);
    lights["light-area"] = {
      id: "light-area",
      type: "area",
      color: "#ffffff",
      intensity: 1,
    };
    expect(deserializeScene(JSON.stringify(document)).ok).toBe(false);
  });
});
