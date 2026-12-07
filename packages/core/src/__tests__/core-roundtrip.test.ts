import {
  SCHEMA_VERSION,
  validateSceneDocument,
  type SceneDocument,
} from "@motionforge/schema";
import { sceneWithPrimitivesFixture } from "@motionforge/schema/fixtures";
import { describe, expect, it } from "vitest";
import {
  SceneMigrationManager,
  createDefaultScene,
  createPrimitiveObject,
  deserializeScene,
  serializeScene,
} from "../index.js";

function validatedPrimitivesFixture(): SceneDocument {
  const result = validateSceneDocument(sceneWithPrimitivesFixture);
  if (!result.ok) {
    throw new Error("fixture should be valid");
  }
  return result.data;
}

function deepFreeze<T>(value: T): T {
  if (value === null || typeof value !== "object") {
    return value;
  }
  Object.freeze(value);
  if (Array.isArray(value)) {
    for (const entry of value) {
      deepFreeze(entry);
    }
    return value;
  }
  for (const child of Object.values(value as object)) {
    deepFreeze(child);
  }
  return value;
}

describe("fixture import", () => {
  it("loads the shared schema fixture from another package", () => {
    const result = validateSceneDocument(sceneWithPrimitivesFixture);
    expect(result.ok).toBe(true);
  });
});

describe("serializeScene and deserializeScene", () => {
  it("round-trips the shared primitives fixture with deep equality", () => {
    const fixture = validatedPrimitivesFixture();
    const serialized = serializeScene(fixture);
    expect(serialized.ok).toBe(true);
    if (!serialized.ok) {
      return;
    }

    const deserialized = deserializeScene(serialized.data);
    expect(deserialized.ok).toBe(true);
    if (!deserialized.ok) {
      return;
    }

    expect(deserialized.data).toEqual(fixture);
  });

  it("keeps serialize(deserialize(serialize(x))) equal to serialize(x)", () => {
    const fixture = validatedPrimitivesFixture();
    const first = serializeScene(fixture);
    expect(first.ok).toBe(true);
    if (!first.ok) {
      return;
    }

    const loaded = deserializeScene(first.data);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) {
      return;
    }

    const second = serializeScene(loaded.data);
    expect(second.ok).toBe(true);
    if (!second.ok) {
      return;
    }

    expect(second.data).toBe(first.data);
  });

  it("preserves unicode names and extreme numeric values", () => {
    const document = structuredClone(validatedPrimitivesFixture());
    document.metadata.name = "场景 π";
    const box = document.objects["mesh-box"];
    if (box === undefined) {
      throw new Error("fixture missing mesh-box");
    }
    box.transform.position = {
      x: -1e-9,
      y: 1e9,
      z: -42.5,
    };

    const serialized = serializeScene(document);
    const deserialized = deserializeScene(
      serialized.ok ? serialized.data : "",
    );
    expect(deserialized.ok).toBe(true);
    if (!deserialized.ok) {
      return;
    }
    expect(deserialized.data.metadata.name).toBe("场景 π");
    expect(deserialized.data.objects["mesh-box"]?.transform.position.y).toBe(
      1e9,
    );
  });

  it("does not mutate frozen inputs when serializing", () => {
    const frozen = deepFreeze(structuredClone(validatedPrimitivesFixture()));
    const before = structuredClone(frozen);
    const result = serializeScene(frozen);
    expect(result.ok).toBe(true);
    expect(frozen).toEqual(before);
  });

  it("returns errors instead of throwing for invalid JSON", () => {
    expect(() => deserializeScene("{")).not.toThrow();
    const result = deserializeScene("{");
    expect(result.ok).toBe(false);
  });

  it("returns errors for non-object JSON", () => {
    const result = deserializeScene("[]");
    expect(result.ok).toBe(false);
  });

  it("returns errors for empty string", () => {
    const result = deserializeScene("");
    expect(result.ok).toBe(false);
  });

  it("returns errors for unsupported schemaVersion that fails validation", () => {
    const document = structuredClone(validatedPrimitivesFixture()) as Record<
      string,
      unknown
    >;
    document.schemaVersion = 2;
    const result = deserializeScene(JSON.stringify(document));
    expect(result.ok).toBe(false);
  });

  it("returns errors for unknown root key after migration pass-through", () => {
    const document = structuredClone(validatedPrimitivesFixture()) as Record<
      string,
      unknown
    >;
    document.unknownKey = true;
    const result = deserializeScene(JSON.stringify(document));
    expect(result.ok).toBe(false);
  });
});

describe("SceneMigrationManager via deserializeScene", () => {
  it("passes current version through unchanged", () => {
    const manager = new SceneMigrationManager();
    const migrated = manager.migrate(validatedPrimitivesFixture());
    expect(migrated.ok).toBe(true);
  });

  it("migrates older versions step by step using registered steps", () => {
    const v0Document = {
      legacy: true,
      schemaVersion: 0,
    };

    const result = deserializeScene(JSON.stringify(v0Document), {
      migrationSteps: [
        {
          fromVersion: 0,
          toVersion: 1,
          migrate: (document) => {
            const legacy = document as Record<string, unknown>;
            const fixture = validatedPrimitivesFixture();
            return {
              ...fixture,
              metadata: {
                ...fixture.metadata,
                name: legacy.legacy === true ? "Migrated from v0" : "Fail",
              },
            };
          },
        },
      ],
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.data.metadata.name).toBe("Migrated from v0");
    expect(result.data.schemaVersion).toBe(SCHEMA_VERSION);
  });

  it("returns a clear error when no migration path exists", () => {
    const result = deserializeScene(
      JSON.stringify({ schemaVersion: 0, objects: {} }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(
      result.errors.some((issue) => issue.message.includes("No migration path")),
    ).toBe(true);
  });

  it("returns newer-version error before validation", () => {
    const result = deserializeScene(
      JSON.stringify({ schemaVersion: SCHEMA_VERSION + 1 }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(
      result.errors.some((issue) =>
        issue.message.includes("newer version of MotionForge"),
      ),
    ).toBe(true);
  });
});

describe("SceneFactory", () => {
  it("createDefaultScene output passes validation", () => {
    const scene = createDefaultScene({
      idGenerator: () => "scene-id",
      clock: () => "2026-01-01T00:00:00.000Z",
    });
    const result = validateSceneDocument(scene);
    expect(result.ok).toBe(true);
  });

  it("createPrimitiveObject output passes validation when embedded in a scene", () => {
    const mesh = createPrimitiveObject(
      "cube",
      { name: "Cube" },
      {
        idGenerator: () => "mesh-cube-1",
        clock: () => "2026-01-01T00:00:00.000Z",
      },
    );

    const scene = createDefaultScene({
      idGenerator: () => "scene-2",
      clock: () => "2026-01-01T00:00:00.000Z",
    });

    const withMesh = {
      ...scene,
      objects: { [mesh.id]: mesh },
      rootIds: [mesh.id],
    };

    const validated = validateSceneDocument(withMesh);
    expect(validated.ok).toBe(true);
  });
});