import {
  addObjectToScene,
  addPrimitiveToScene,
  createDefaultScene,
  createPrimitiveObject,
} from "@motionforge/core";
import { validateSceneDocument } from "@motionforge/schema";
import { describe, expect, it } from "vitest";
import { commitTransform } from "./commit-transform";

const baseTransform = {
  position: { x: 0, y: 0.5, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  scale: { x: 1, y: 1, z: 1 },
};

describe("commitTransform", () => {
  it("returns a document that passes schema validation", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "sphere");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const objectId = added.data.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    const result = commitTransform(added.data, objectId, {
      ...baseTransform,
      position: { x: 2, y: 0.5, z: 1 },
    });
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") {
      return;
    }
    const validated = validateSceneDocument(result.document);
    expect(validated.ok).toBe(true);
  });

  it("does not mutate a deep-frozen input document", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const objectId = added.data.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    const frozen = Object.freeze(
      structuredClone(added.data),
    ) as (typeof added)["data"];
    Object.freeze(frozen.objects);
    const result = commitTransform(frozen, objectId, {
      ...baseTransform,
      position: { x: 1, y: 0.5, z: 0 },
    });
    expect(result.kind).toBe("ok");
    expect(frozen.objects[objectId]?.transform.position.x).not.toBe(1);
  });

  it("returns an error for an unknown object id", () => {
    const result = commitTransform(createDefaultScene(), "missing", baseTransform);
    expect(result.kind).toBe("error");
  });

  it("returns an error for zero scale", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "sphere");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const objectId = added.data.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    const result = commitTransform(added.data, objectId, {
      ...baseTransform,
      scale: { x: 0, y: 1, z: 1 },
    });
    expect(result.kind).toBe("error");
  });

  it("returns an error for NaN scale", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "sphere");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const objectId = added.data.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    const result = commitTransform(added.data, objectId, {
      ...baseTransform,
      scale: { x: Number.NaN, y: 1, z: 1 },
    });
    expect(result.kind).toBe("error");
  });

  it("returns an error for Infinity position", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "sphere");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const objectId = added.data.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    const result = commitTransform(added.data, objectId, {
      ...baseTransform,
      position: { x: Number.POSITIVE_INFINITY, y: 0, z: 0 },
    });
    expect(result.kind).toBe("error");
  });

  it('returns "no-change" when the transform is unchanged', () => {
    const added = addPrimitiveToScene(createDefaultScene(), "plane");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const objectId = added.data.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    const object = added.data.objects[objectId];
    expect(object).toBeDefined();
    if (object === undefined) {
      return;
    }
    const result = commitTransform(added.data, objectId, object.transform);
    expect(result.kind).toBe("no-change");
  });

  it("keeps parentId when committing a child object transform", () => {
    const parentAdded = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(parentAdded.ok).toBe(true);
    if (!parentAdded.ok) {
      return;
    }
    const parentId = parentAdded.data.rootIds[0];
    expect(parentId).toBeDefined();
    if (parentId === undefined) {
      return;
    }
    const child = createPrimitiveObject("sphere", {
      name: "Child",
      parentId,
      transform: {
        position: { x: 0.5, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    });
    const withChild = addObjectToScene(parentAdded.data, child);
    expect(withChild.ok).toBe(true);
    if (!withChild.ok) {
      return;
    }
    const childId = child.id;
    const result = commitTransform(withChild.data, childId, {
      position: { x: 1, y: 1.5, z: 0.25 },
      rotation: { x: 0, y: 0.5, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    });
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") {
      return;
    }
    expect(result.document.objects[childId]?.parentId).toBe(parentId);
  });
});