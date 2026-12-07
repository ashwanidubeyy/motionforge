import {
  addPrimitiveToScene,
  createDefaultScene,
  createPrimitiveObject,
} from "@motionforge/core";
import { Mesh, Color } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildScene } from "../scene-manager.js";

function buildHandle() {
  const built = buildScene(createDefaultScene());
  expect(built.ok).toBe(true);
  if (!built.ok) {
    throw new Error("build failed");
  }
  return built.data;
}

describe("SceneHandle patch APIs", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("replaceObject", () => {
    it("updates mesh structure and disposes replaced geometry exactly once", () => {
      const withSphere = addPrimitiveToScene(createDefaultScene(), "sphere");
      expect(withSphere.ok).toBe(true);
      if (!withSphere.ok) {
        return;
      }
      const built = buildScene(withSphere.data);
      expect(built.ok).toBe(true);
      if (!built.ok) {
        return;
      }
      const handle = built.data;
      const objectId = Object.keys(withSphere.data.objects)[0];
      expect(objectId).toBeDefined();
      if (objectId === undefined) {
        handle.dispose();
        return;
      }
      const mesh = handle.getObject(objectId);
      expect(mesh instanceof Mesh).toBe(true);
      if (!(mesh instanceof Mesh)) {
        handle.dispose();
        return;
      }
      const disposeSpy = vi.spyOn(mesh.geometry, "dispose");
      const replacement = createPrimitiveObject("cube", { name: "Box" });
      replacement.id = objectId;
      handle.replaceObject(replacement);
      expect(handle.getObject(objectId)?.name).toBe("Box");
      expect(disposeSpy).toHaveBeenCalledTimes(1);
      handle.dispose();
    });

    it("does not throw when called after dispose", () => {
      const handle = buildHandle();
      handle.dispose();
      expect(() => {
        handle.replaceObject(
          createPrimitiveObject("sphere", { name: "Ghost" }),
        );
      }).not.toThrow();
    });
  });

  describe("reparentObject", () => {
    it("attaches the child object to the new parent in the handle", () => {
      const parentAdded = addPrimitiveToScene(createDefaultScene(), "cube", {
        name: "Parent",
      });
      expect(parentAdded.ok).toBe(true);
      if (!parentAdded.ok) {
        return;
      }
      const parentId = Object.keys(parentAdded.data.objects)[0];
      expect(parentId).toBeDefined();
      if (parentId === undefined) {
        return;
      }
      const childAdded = addPrimitiveToScene(parentAdded.data, "sphere", {
        name: "Child",
        parentId,
      });
      expect(childAdded.ok).toBe(true);
      if (!childAdded.ok) {
        return;
      }
      const childId = Object.keys(childAdded.data.objects).find(
        (id) => childAdded.data.objects[id]?.name === "Child",
      );
      expect(childId).toBeDefined();
      if (childId === undefined) {
        return;
      }
      const built = buildScene(childAdded.data);
      expect(built.ok).toBe(true);
      if (!built.ok) {
        return;
      }
      const handle = built.data;
      const newRoot = createPrimitiveObject("cube", { name: "Root" });
      handle.addObject(newRoot);
      handle.reparentObject(childId, newRoot.id);
      expect(handle.getObject(childId)?.parent).toBe(handle.getObject(newRoot.id));
      handle.dispose();
    });

    it("ignores unknown object ids", () => {
      const handle = buildHandle();
      handle.reparentObject("missing-id", null);
      handle.dispose();
    });
  });

  describe("setBackgroundColor", () => {
    it("applies the color to the handle scene background", () => {
      const handle = buildHandle();
      handle.setBackgroundColor("#ff0000");
      expect((handle.scene.background as Color).getHexString()).toBe("ff0000");
      handle.dispose();
    });

    it("no-ops after dispose without throwing", () => {
      const handle = buildHandle();
      handle.dispose();
      expect(() => {
        handle.setBackgroundColor("#00ff00");
      }).not.toThrow();
    });
  });
});