import {
  createDefaultScene,
  addPrimitiveToScene,
  setObjectTransform,
  setSceneBackgroundColor,
} from "@motionforge/core";
import { describe, expect, it } from "vitest";
import { diffScenes } from "./diff-scenes";

describe("diffScenes", () => {
  it("returns no operations for identical documents", () => {
    const document = createDefaultScene();
    expect(diffScenes(document, structuredClone(document))).toEqual([]);
  });

  it("emits updateTransform for transform-only edits", () => {
    const previous = createDefaultScene();
    const withSphere = addPrimitiveToScene(previous, "sphere");
    expect(withSphere.ok).toBe(true);
    if (!withSphere.ok) {
      return;
    }
    const id = Object.keys(withSphere.data.objects)[0];
    expect(id).toBeDefined();
    if (id === undefined) {
      return;
    }
    const object = withSphere.data.objects[id];
    expect(object).toBeDefined();
    if (object === undefined) {
      return;
    }
    const nextResult = setObjectTransform(withSphere.data, id, {
      ...object.transform,
      position: { x: 2, y: 0, z: 0 },
    });
    expect(nextResult.ok).toBe(true);
    if (!nextResult.ok) {
      return;
    }
    const operations = diffScenes(withSphere.data, nextResult.data);
    expect(operations).toEqual([
      {
        type: "updateTransform",
        id,
        transform: nextResult.data.objects[id]?.transform,
      },
    ]);
  });

  it("emits rebuild when object ids are fully replaced", () => {
    const previous = createDefaultScene();
    const withSphere = addPrimitiveToScene(previous, "sphere");
    expect(withSphere.ok).toBe(true);
    if (!withSphere.ok) {
      return;
    }
    const withCube = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(withCube.ok).toBe(true);
    if (!withCube.ok) {
      return;
    }
    expect(diffScenes(withSphere.data, withCube.data)).toEqual([
      { type: "rebuild" },
    ]);
  });

  it("emits setBackground when the background color changes", () => {
    const previous = createDefaultScene();
    const nextResult = setSceneBackgroundColor(previous, "#112233");
    expect(nextResult.ok).toBe(true);
    if (!nextResult.ok) {
      return;
    }
    expect(diffScenes(previous, nextResult.data)).toEqual([
      { type: "setBackground", color: "#112233" },
    ]);
  });
});
