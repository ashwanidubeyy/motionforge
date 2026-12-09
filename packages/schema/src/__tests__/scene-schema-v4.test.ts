import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { deserializeScene } from "@motionforge/core";
import { migrateDocumentV3ToV4 } from "@motionforge/core";
import { createEmptyScene } from "../create-empty-scene.js";
import { SCHEMA_VERSION } from "../scene-schema.js";
import { validateSceneDocument } from "../validate.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

describe("schema v4", () => {
  it("empty scene includes interactions, physics, and effects defaults", () => {
    const document = createEmptyScene({ name: "v4" });
    expect(document.schemaVersion).toBe(SCHEMA_VERSION);
    expect(document.interactions.ruleOrder).toEqual([]);
    expect(document.physics.enabled).toBe(false);
    expect(document.effects.particleSystems).toEqual({});
    expect(validateSceneDocument(document).ok).toBe(true);
  });

  it("rejects unknown clip id in interaction action", () => {
    const document = createEmptyScene({ name: "bad-rule" });
    const ruleId = "rule-1";
    document.interactions = {
      ruleOrder: [ruleId],
      rules: {
        [ruleId]: {
          id: ruleId,
          name: "Bad",
          enabled: true,
          trigger: { kind: "sceneLoad" },
          actions: [{ kind: "playClip", clipId: "missing-clip" }],
        },
      },
    };
    const result = validateSceneDocument(document);
    expect(result.ok).toBe(false);
  });

  it("migrates v3 fixture preserving metadata.updatedAt", () => {
    const fixturePath = join(
      __dirname,
      "../../../../examples/animation-showcase/cube-bounce.v3.json",
    );
    const json = readFileSync(fixturePath, "utf8");
    const parsed = JSON.parse(json) as unknown;
    const migrated = migrateDocumentV3ToV4(parsed);
    expect(migrated).not.toHaveProperty("ok");
    const validated = validateSceneDocument(migrated);
    expect(validated.ok).toBe(true);
    if (!validated.ok) {
      return;
    }
    expect(validated.data.schemaVersion).toBe(4);
    expect(validated.data.metadata.updatedAt).toBe("2026-01-01T00:00:00.000Z");
    expect(validated.data.animations.clipOrder.length).toBeGreaterThan(0);
  });

  it("validates the duck-model GLB example scene", () => {
    const fixturePath = join(
      __dirname,
      "../../../../examples/duck-model/scene.v4.json",
    );
    const json = readFileSync(fixturePath, "utf8");
    const validated = validateSceneDocument(JSON.parse(json) as unknown);
    if (!validated.ok) {
      throw new Error(JSON.stringify(validated.errors, null, 2));
    }
    expect(validated.data.objects["obj-duck"]?.type).toBe("model");
    expect(validated.data.assetManifest[0]?.uri).toContain("Duck.glb");
    const deserialized = deserializeScene(json);
    expect(deserialized.ok).toBe(true);
  });

  it("validates the kestrel pod product showcase", () => {
    const fixturePath = join(
      __dirname,
      "../../../../examples/kestrel-pod/scene.v4.json",
    );
    const json = readFileSync(fixturePath, "utf8");
    const validated = validateSceneDocument(JSON.parse(json) as unknown);
    if (!validated.ok) {
      throw new Error(JSON.stringify(validated.errors, null, 2));
    }
    expect(validated.data.schemaVersion).toBe(4);
    expect(validated.data.settings.backgroundColor).toBe("#0a0d14");
    expect(validated.data.objects["pod-assembly"]?.type).toBe("group");
    expect(validated.data.animations.clipOrder).toEqual([
      "clip-scroll-showcase",
      "clip-pulse-demo",
    ]);
    expect(validated.data.animations.clips["clip-scroll-showcase"]?.name).toBe(
      "Scroll Showcase",
    );
    expect(validated.data.animations.clips["clip-pulse-demo"]?.name).toBe(
      "Live Pulse Demo",
    );
    expect(
      validated.data.interactions.rules["rule-scroll-scrub"]?.actions[0]?.kind,
    ).toBe("setClipTime");
    expect(
      validated.data.effects.particleSystems["fx-halo-spark"]?.hostObjectId,
    ).toBe("led-halo-ring");
    const deserialized = deserializeScene(json);
    expect(deserialized.ok).toBe(true);
  });

  it("accepts model objects and material texture asset references", () => {
    const document = createEmptyScene({ name: "model-scene" });
    document.assetManifest = [
      {
        id: "ship-model",
        uri: "assets/ship.glb",
        kind: "model",
      },
      {
        id: "albedo",
        uri: "assets/albedo.png",
        kind: "image",
      },
    ];
    const materialId = Object.keys(document.materials)[0];
    if (materialId === undefined) {
      throw new Error("expected default material");
    }
    const baseMaterial = document.materials[materialId];
    if (baseMaterial === undefined) {
      throw new Error("expected default material");
    }
    document.materials[materialId] = {
      ...baseMaterial,
      mapAssetId: "albedo",
    };
    const defaultTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    };
    document.objects = {
      ship: {
        id: "ship",
        name: "Ship",
        type: "model",
        parentId: null,
        visible: true,
        transform: defaultTransform,
        assetId: "ship-model",
        materialId,
      },
    };
    document.rootIds = ["ship"];
    const validated = validateSceneDocument(document);
    if (!validated.ok) {
      throw new Error(JSON.stringify(validated.errors, null, 2));
    }
    expect(validated.data.objects.ship?.type).toBe("model");
  });

  it("deserializes v3 json through core migration", () => {
    const fixturePath = join(
      __dirname,
      "../../../../examples/animation-showcase/cube-bounce.v3.json",
    );
    const result = deserializeScene(readFileSync(fixturePath, "utf8"));
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.schemaVersion).toBe(4);
  });
});
