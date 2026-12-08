import { addPrimitiveToScene, createDefaultScene } from "@motionforge/core";
import { createEmptyScene, DEFAULT_MATERIAL_ID } from "@motionforge/schema";
import type { SceneDocument } from "@motionforge/schema";
import { DirectionalLight, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";
import { buildScene } from "../scene-manager.js";
import type { SceneHandle } from "../scene-handle.js";

function mustHandle(document: SceneDocument): SceneHandle {
  const built = buildScene(document);
  expect(built.ok).toBe(true);
  if (!built.ok) {
    throw new Error("build failed");
  }
  return built.data;
}

describe("SceneHandle id patches", () => {
  it("renames and hides without replacing the Object3D", () => {
    const document = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(document.ok).toBe(true);
    if (!document.ok) {
      return;
    }
    const handle = mustHandle(document.data);
    const id = Object.keys(document.data.objects)[0];
    if (id === undefined) {
      handle.dispose();
      return;
    }
    const mesh = handle.getObject(id);
    handle.renameObject(id, "Wheel");
    handle.setObjectVisible(id, false);
    expect(handle.getObject(id)).toBe(mesh);
    expect(mesh?.name).toBe("Wheel");
    expect(mesh?.visible).toBe(false);
    handle.dispose();
  });

  it("replaces geometry once and keeps a shared material", () => {
    const first = addPrimitiveToScene(createDefaultScene(), "cube", {
      name: "A",
    });
    expect(first.ok).toBe(true);
    if (!first.ok) {
      return;
    }
    const second = addPrimitiveToScene(first.data, "sphere", { name: "B" });
    expect(second.ok).toBe(true);
    if (!second.ok) {
      return;
    }
    const handle = mustHandle(second.data);
    const id = Object.keys(first.data.objects)[0];
    if (id === undefined) {
      handle.dispose();
      return;
    }
    const mesh = handle.getObject(id);
    if (
      !(mesh instanceof Mesh) ||
      !(mesh.material instanceof MeshStandardMaterial)
    ) {
      throw new Error("expected a mesh");
    }
    const geometryDispose = vi.spyOn(mesh.geometry, "dispose");
    const materialDispose = vi.spyOn(mesh.material, "dispose");
    handle.replaceGeometry(id, {
      type: "box",
      width: 2,
      height: 1,
      depth: 1,
    });
    expect(geometryDispose).toHaveBeenCalledTimes(1);
    expect(materialDispose).not.toHaveBeenCalled();
    const replaced = handle.getObject(id);
    expect(replaced).not.toBe(mesh);
    expect(replaced instanceof Mesh).toBe(true);
    if (replaced instanceof Mesh) {
      expect(replaced.material).toBe(mesh.material);
    }
    handle.dispose();
    expect(() => {
      handle.replaceGeometry(id, {
        type: "box",
        width: 1,
        height: 1,
        depth: 1,
      });
      handle.renameObject(id, "Gone");
      handle.setObjectVisible(id, true);
      handle.addLight({
        id: "light-extra",
        type: "ambient",
        color: "#ffffff",
        intensity: 1,
      });
      handle.removeLight("light-extra");
      handle.updateLight({
        id: "missing",
        type: "ambient",
        color: "#ffffff",
        intensity: 1,
      });
      handle.updateCamera({
        id: "camera",
        type: "perspective",
        fov: 40,
        near: 0.1,
        far: 10,
        position: { x: 0, y: 0, z: 1 },
        target: { x: 0, y: 0, z: 0 },
      });
      handle.setActiveCamera({
        id: "camera",
        type: "perspective",
        fov: 40,
        near: 0.1,
        far: 10,
        position: { x: 0, y: 0, z: 1 },
        target: { x: 0, y: 0, z: 0 },
      });
    }).not.toThrow();
  });

  it("throws for an unknown object while the handle is live", () => {
    const handle = mustHandle(createDefaultScene());
    expect(() => {
      handle.renameObject("missing", "Name");
    }).toThrow(/Unknown object/);
    handle.dispose();
  });

  it("moves a directional target to the document world position", () => {
    const base = createEmptyScene({ name: "lights" });
    const document: SceneDocument = {
      ...base,
      lights: {
        ...base.lights,
        "light-key": {
          id: "light-key",
          type: "directional",
          color: "#ffffff",
          intensity: 2,
          position: { x: 5, y: 10, z: 7 },
          target: { x: 0, y: 0, z: 0 },
        },
      },
    };
    const handle = mustHandle(document);
    handle.updateLight({
      id: "light-key",
      type: "directional",
      color: "#ffddaa",
      intensity: 4,
      position: { x: 1, y: 2, z: 3 },
      target: { x: 0.4, y: -1, z: 0.2 },
    });
    const light = handle.getLight("light-key");
    expect(light).toBeInstanceOf(DirectionalLight);
    if (!(light instanceof DirectionalLight)) {
      handle.dispose();
      return;
    }
    const world = new Vector3();
    light.target.getWorldPosition(world);
    expect(world.x).toBeCloseTo(0.4);
    expect(world.y).toBeCloseTo(-1);
    expect(world.z).toBeCloseTo(0.2);
    expect(light.intensity).toBe(4);
    const next: SceneDocument = {
      ...document,
      lights: {
        ...document.lights,
        "light-key": {
          id: "light-key",
          type: "directional",
          color: "#ffddaa",
          intensity: 4,
          position: { x: 1, y: 2, z: 3 },
          target: { x: 0.4, y: -1, z: 0.2 },
        },
      },
    };
    const fresh = mustHandle(next);
    const freshLight = fresh.getLight("light-key");
    if (freshLight instanceof DirectionalLight) {
      const freshWorld = new Vector3();
      freshLight.target.getWorldPosition(freshWorld);
      expect(world.x).toBeCloseTo(freshWorld.x);
      expect(world.y).toBeCloseTo(freshWorld.y);
      expect(world.z).toBeCloseTo(freshWorld.z);
    }
    fresh.dispose();
    handle.removeLight("light-key");
    expect(handle.getLight("light-key")).toBeUndefined();
    expect(light.parent).toBeNull();
    expect(light.target.parent).toBeNull();
    handle.dispose();
  });

  it("updates the document camera without touching a second camera record", () => {
    const base = createEmptyScene({ name: "cameras" });
    const activeId = base.activeCameraId;
    const active = base.cameras[activeId];
    if (active === undefined) {
      throw new Error("missing camera");
    }
    const handle = mustHandle(base);
    handle.updateCamera({ ...active, fov: 33 });
    expect(handle.getDocumentCamera().fov).toBe(33);
    expect(handle.getDocumentCamera().id).toBe(activeId);
    handle.setActiveCamera({
      id: "camera-alt",
      type: "perspective",
      fov: 18,
      near: 0.5,
      far: 80,
      position: { x: 9, y: 1, z: 2 },
      target: { x: 0, y: 2, z: 0 },
    });
    const state = handle.getDocumentCamera();
    expect(state.id).toBe("camera-alt");
    expect(state.fov).toBe(18);
    expect(state.position).toEqual({ x: 9, y: 1, z: 2 });
    expect(state.target).toEqual({ x: 0, y: 2, z: 0 });
    expect(handle.camera.name).toBe("camera-alt");
    handle.dispose();
  });

  it("uses the default material id constant on a built mesh", () => {
    const document = addPrimitiveToScene(createDefaultScene(), "plane");
    expect(document.ok).toBe(true);
    if (!document.ok) {
      return;
    }
    const handle = mustHandle(document.data);
    const id = Object.keys(document.data.objects)[0];
    const mesh = id === undefined ? undefined : handle.getObject(id);
    if (mesh instanceof Mesh) {
      expect(mesh.userData.motionforgeMaterialId).toBe(DEFAULT_MATERIAL_ID);
    }
    handle.dispose();
  });
});
