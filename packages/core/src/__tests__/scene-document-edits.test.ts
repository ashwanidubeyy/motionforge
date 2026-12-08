import { createDefaultScene } from "../scene-factory.js";
import {
  addObjectToScene,
  addPrimitiveToScene,
  moveLight,
  removeObjectFromScene,
  renameObject,
  setActiveCamera,
  setCameraFov,
  setLightIntensity,
  setMaterialColor,
  setObjectTransform,
  setObjectVisible,
  setSceneBackgroundColor,
} from "../scene-document-edits.js";
import type { CoreResult } from "../results.js";
import type { SceneDocument } from "@motionforge/schema";
import { validateSceneDocument } from "@motionforge/schema";
import { describe, expect, it } from "vitest";

function freezeDeep<T>(value: T): T {
  if (value === null || typeof value !== "object") {
    return value;
  }
  Object.freeze(value);
  for (const entry of Object.values(value)) {
    freezeDeep(entry);
  }
  return value;
}

describe("scene document edits", () => {
  it("addPrimitiveToScene returns a document that passes schema validation", () => {
    const base = createDefaultScene();
    const frozen = freezeDeep(structuredClone(base));
    const result = addPrimitiveToScene(frozen, "sphere");
    expect(result.ok).toBe(true);
    if (result.ok) {
      const validated = validateSceneDocument(result.data);
      expect(validated.ok).toBe(true);
      expect(Object.keys(frozen.objects).length).toBe(
        Object.keys(base.objects).length,
      );
    }
  });

  it("addPrimitiveToScene does not mutate a deep-frozen input document", () => {
    const base = createDefaultScene();
    const frozen = freezeDeep(structuredClone(base));
    void addPrimitiveToScene(frozen, "cube");
    expect(Object.keys(frozen.objects).length).toBe(
      Object.keys(base.objects).length,
    );
  });

  it("removeObjectFromScene returns an error for unknown object id", () => {
    const base = createDefaultScene();
    const result = removeObjectFromScene(base, "missing-id");
    expect(result.ok).toBe(false);
  });

  it("removes an object and its descendants from the document", () => {
    const base = createDefaultScene();
    const parent = addPrimitiveToScene(base, "cube", { name: "Parent" });
    expect(parent.ok).toBe(true);
    if (!parent.ok) {
      return;
    }
    const child = addPrimitiveToScene(parent.data, "sphere", {
      name: "Child",
      parentId: Object.keys(parent.data.objects).find(
        (id) => parent.data.objects[id]?.name === "Parent",
      ),
    });
    expect(child.ok).toBe(true);
    if (!child.ok) {
      return;
    }
    const parentId = Object.keys(child.data.objects).find(
      (id) => child.data.objects[id]?.name === "Parent",
    );
    expect(parentId).toBeDefined();
    if (parentId === undefined) {
      return;
    }
    const removed = removeObjectFromScene(child.data, parentId);
    expect(removed.ok).toBe(true);
    if (removed.ok) {
      expect(Object.keys(removed.data.objects).length).toBe(0);
      expect(removed.data.rootIds.length).toBe(0);
    }
  });

  it("updates transform for a known object", () => {
    const withSphere = addPrimitiveToScene(createDefaultScene(), "sphere");
    expect(withSphere.ok).toBe(true);
    if (!withSphere.ok) {
      return;
    }
    const id = Object.keys(withSphere.data.objects)[0];
    expect(id).toBeDefined();
    if (id === undefined) {
      return;
    }
    const moved = setObjectTransform(withSphere.data, id, {
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    });
    expect(moved.ok).toBe(true);
    if (moved.ok) {
      expect(moved.data.objects[id]?.transform.position.x).toBe(1);
    }
  });

  it("setSceneBackgroundColor returns a validated document with the new color", () => {
    const base = createDefaultScene();
    const result = setSceneBackgroundColor(base, "#aabbcc");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.settings.backgroundColor).toBe("#aabbcc");
      expect(validateSceneDocument(result.data).ok).toBe(true);
    }
  });

  it("addObjectToScene rejects duplicate object ids", () => {
    const base = createDefaultScene();
    const first = addPrimitiveToScene(base, "cube");
    expect(first.ok).toBe(true);
    if (!first.ok) {
      return;
    }
    const id = Object.keys(first.data.objects)[0];
    const object = id === undefined ? undefined : first.data.objects[id];
    expect(object).toBeDefined();
    if (object === undefined) {
      return;
    }
    if (object.type !== "mesh") {
      throw new Error("expected mesh from primitive");
    }
    const duplicate = addObjectToScene(first.data, object);
    expect(duplicate.ok).toBe(false);
  });
});

function mustDocument(result: CoreResult<SceneDocument>): SceneDocument {
  if (!result.ok) {
    throw new Error(result.errors.map((error) => error.message).join("\n"));
  }
  return result.data;
}

function jsonOf(document: SceneDocument): string {
  return JSON.stringify(document);
}

describe("id patch document mutators", () => {
  function sceneWithCube(): { document: SceneDocument; objectId: string } {
    const document = mustDocument(
      addPrimitiveToScene(createDefaultScene(), "cube"),
    );
    const objectId = Object.keys(document.objects)[0];
    if (objectId === undefined) {
      throw new Error("expected a cube");
    }
    return { document, objectId };
  }

  it("returns schema-valid documents and leaves a deep-frozen input unchanged", () => {
    const { document, objectId } = sceneWithCube();
    const cameraId = document.activeCameraId;
    const materialId = "material-default";
    const lightId = Object.keys(document.lights).find(
      (id) => document.lights[id]?.type === "directional",
    );
    if (lightId === undefined) {
      throw new Error("expected a directional light");
    }
    const frozen = freezeDeep(structuredClone(document));
    const before = jsonOf(frozen);
    const visible = setObjectVisible(frozen, objectId, false);
    const renamed = renameObject(frozen, objectId, "Renamed cube");
    const colored = setMaterialColor(frozen, materialId, "#112233");
    const intensity = setLightIntensity(frozen, lightId, 2.5);
    const moved = moveLight(frozen, lightId, { x: 1, y: 2, z: 3 });
    const fov = setCameraFov(frozen, cameraId, 35);
    const active = setActiveCamera(frozen, cameraId);
    for (const result of [
      visible,
      renamed,
      colored,
      intensity,
      moved,
      fov,
      active,
    ]) {
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(validateSceneDocument(result.data).ok).toBe(true);
      }
    }
    expect(jsonOf(frozen)).toBe(before);
    if (visible.ok) {
      expect(visible.data.objects[objectId]?.visible).toBe(false);
    }
    if (renamed.ok) {
      expect(renamed.data.objects[objectId]?.name).toBe("Renamed cube");
    }
    if (colored.ok) {
      expect(colored.data.materials[materialId]?.color).toBe("#112233");
    }
    if (moved.ok) {
      const light = moved.data.lights[lightId];
      if (light?.type === "directional") {
        expect(light.position).toEqual({ x: 1, y: 2, z: 3 });
      }
    }
    if (fov.ok) {
      expect(fov.data.cameras[cameraId]?.fov).toBe(35);
    }
  });

  it("returns a typed error for an unknown id", () => {
    const document = createDefaultScene();
    const results = [
      setObjectVisible(document, "missing-object", true),
      renameObject(document, "missing-object", "Name"),
      setMaterialColor(document, "missing-material", "#ffffff"),
      setLightIntensity(document, "missing-light", 1),
      moveLight(document, "missing-light", { x: 0, y: 1, z: 0 }),
      setCameraFov(document, "missing-camera", 40),
      setActiveCamera(document, "missing-camera"),
    ];
    for (const result of results) {
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors.length).toBeGreaterThan(0);
        expect(result.errors[0]?.path.length).toBeGreaterThan(0);
        expect(result.errors[0]?.message.length).toBeGreaterThan(0);
      }
    }
  });

  it("rejects moving an ambient light", () => {
    const document = createDefaultScene();
    const ambientId = Object.keys(document.lights).find(
      (id) => document.lights[id]?.type === "ambient",
    );
    expect(ambientId).toBeDefined();
    if (ambientId === undefined) {
      return;
    }
    const result = moveLight(document, ambientId, { x: 1, y: 0, z: 0 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0]?.message).toBe("Ambient lights have no position");
    }
  });
});
