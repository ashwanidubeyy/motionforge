import { createEmptyScene } from "@motionforge/schema";
import { deserializeScene } from "@motionforge/core";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Color, PointLight, Scene } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildScene } from "../scene-manager.js";
import { LightingManager } from "../lighting-manager.js";
import type { SceneDocument } from "@motionforge/schema";

describe("LightingManager and scene lights", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("adds point lights with document position and migration defaults", () => {
    const scene = new Scene();
    const manager = new LightingManager();
    manager.addLights(scene, {
      "pt-a": {
        id: "pt-a",
        type: "point",
        color: "#176bff",
        intensity: 35,
        position: { x: -4, y: 3, z: 2 },
        distance: 0,
        decay: 2,
      },
    });
    const point = manager.getLight("pt-a");
    expect(point).toBeInstanceOf(PointLight);
    if (!(point instanceof PointLight)) {
      return;
    }
    expect(point.intensity).toBe(35);
    expect(point.position.x).toBe(-4);
    expect((point.userData as { motionforgeId?: string }).motionforgeId).toBe(
      "pt-a",
    );
  });

  it("updates point light color and intensity in place", () => {
    const scene = new Scene();
    const manager = new LightingManager();
    const data: SceneDocument["lights"][string] = {
      id: "pt-b",
      type: "point",
      color: "#ffffff",
      intensity: 1,
      position: { x: 0, y: 1, z: 0 },
      distance: 0,
      decay: 2,
    };
    manager.addLights(scene, { "pt-b": data });
    manager.updateLight({
      ...data,
      color: "#ff0000",
      intensity: 10,
      position: { x: 1, y: 2, z: 3 },
    });
    const point = manager.getLight("pt-b");
    if (!(point instanceof PointLight)) {
      throw new Error("expected point light");
    }
    expect(point.intensity).toBe(10);
    expect(point.color.equals(new Color("#ff0000"))).toBe(true);
    expect(point.position.x).toBe(1);
  });

  it("removes and disposes a point light", () => {
    const scene = new Scene();
    const manager = new LightingManager();
    manager.addLights(scene, {
      "pt-c": {
        id: "pt-c",
        type: "point",
        color: "#ffffff",
        intensity: 1,
        position: { x: 0, y: 0, z: 0 },
        distance: 0,
        decay: 2,
      },
    });
    const point = manager.getLight("pt-c");
    if (!(point instanceof PointLight)) {
      throw new Error("expected point light");
    }
    const disposeSpy = vi.spyOn(point, "dispose");
    manager.removeLight("pt-c");
    expect(disposeSpy).toHaveBeenCalledTimes(1);
    expect(manager.getLight("pt-c")).toBeUndefined();
  });

  it("disposes all lights when the scene handle is disposed", () => {
    const base = createEmptyScene({ name: "lights" });
    const document: SceneDocument = {
      ...base,
      lights: {
        ...base.lights,
        "pt-d": {
          id: "pt-d",
          type: "point",
          color: "#ffffff",
          intensity: 1,
          position: { x: 0, y: 2, z: 0 },
          distance: 0,
          decay: 2,
        },
      },
    };
    const built = buildScene(document);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const disposeSpy = vi.spyOn(PointLight.prototype, "dispose");
    built.data.dispose();
    expect(disposeSpy).toHaveBeenCalled();
  });

  it("builds migrated product showcase including point lights", () => {
    const carPath = join(
      fileURLToPath(new URL(".", import.meta.url)),
      "../../../../examples/product-showcase/car.json",
    );
    const loaded = deserializeScene(readFileSync(carPath, "utf8"));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) {
      return;
    }
    const built = buildScene(loaded.data);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const blue = built.data.scene.children.find(
      (child) =>
        child instanceof PointLight &&
        (child.userData as { motionforgeId?: string }).motionforgeId ===
          "light-blue",
    );
    expect(blue instanceof PointLight).toBe(true);
    built.data.dispose();
  });
});