import { createDefaultScene } from "../scene-factory.js";
import {
  addObjectToScene,
  addPrimitiveToScene,
  removeObjectFromScene,
  setObjectTransform,
  setSceneBackgroundColor,
} from "../scene-document-edits.js";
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