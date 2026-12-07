import {
  createDefaultScene,
  createPrimitiveObject,
  deserializeScene,
} from "@motionforge/core";
import {
  createEmptyScene,
  DEFAULT_MATERIAL_ID,
  defaultStandardMaterialRecord,
} from "@motionforge/schema";
import { sceneWithPrimitivesFixture } from "@motionforge/schema/fixtures";
import { Mesh, MeshStandardMaterial } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildScene } from "../scene-manager.js";
import type { SceneDocument } from "@motionforge/schema";

function sceneWithSharedMaterial(): SceneDocument {
  const base = createEmptyScene({ name: "shared-mat" });
  const transform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const meshA = {
    id: "mesh-a",
    name: "A",
    type: "mesh" as const,
    parentId: null,
    visible: true,
    materialId: DEFAULT_MATERIAL_ID,
    geometry: { type: "box" as const, width: 1, height: 1, depth: 1 },
    transform,
  };
  const meshB = {
    ...meshA,
    id: "mesh-b",
    name: "B",
    geometry: { type: "sphere" as const, radius: 0.5 },
  };
  return {
    ...base,
    objects: { "mesh-a": meshA, "mesh-b": meshB },
    rootIds: ["mesh-a", "mesh-b"],
  };
}

describe("document materials in buildScene", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("shares one Three material when two meshes use the same materialId", () => {
    const built = buildScene(sceneWithSharedMaterial());
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const a = built.data.getObject("mesh-a");
    const b = built.data.getObject("mesh-b");
    if (!(a instanceof Mesh) || !(b instanceof Mesh)) {
      throw new Error("expected meshes");
    }
    expect(a.material).toBe(b.material);
    built.data.dispose();
  });

  it("updates both meshes when updateMaterial changes the shared definition", () => {
    const built = buildScene(sceneWithSharedMaterial());
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const a = built.data.getObject("mesh-a");
    if (!(a instanceof Mesh) || !(a.material instanceof MeshStandardMaterial)) {
      throw new Error("expected mesh with standard material");
    }
    built.data.updateMaterial(DEFAULT_MATERIAL_ID, {
      ...defaultStandardMaterialRecord,
      color: "#ff0000",
    });
    const b = built.data.getObject("mesh-b");
    if (!(b instanceof Mesh) || !(b.material instanceof MeshStandardMaterial)) {
      throw new Error("expected second mesh");
    }
    expect(a.material.color.getHexString()).toBe("ff0000");
    expect(b.material).toBe(a.material);
    built.data.dispose();
  });

  it("does not dispose shared material until the last mesh is removed", () => {
    const built = buildScene(sceneWithSharedMaterial());
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const disposeSpy = vi.spyOn(MeshStandardMaterial.prototype, "dispose");
    built.data.removeObject("mesh-a");
    expect(disposeSpy).not.toHaveBeenCalled();
    built.data.removeObject("mesh-b");
    expect(disposeSpy).toHaveBeenCalledTimes(1);
    built.data.dispose();
  });

  it("disposes all materials on handle dispose", () => {
    const built = buildScene(sceneWithSharedMaterial());
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const disposeSpy = vi.spyOn(MeshStandardMaterial.prototype, "dispose");
    built.data.dispose();
    expect(disposeSpy).toHaveBeenCalledTimes(1);
    built.data.dispose();
    expect(disposeSpy.mock.calls.length).toBe(1);
  });

  it("setObjectMaterial swaps mesh material and releases the old ref", () => {
    const base = createEmptyScene({ name: "swap" });
    const document: SceneDocument = {
      ...base,
      materials: {
        ...base.materials,
        "mat-red": {
          id: "mat-red",
          name: "Red",
          type: "standard",
          color: "#ff0000",
          emissive: "#000000",
          emissiveIntensity: 0,
          roughness: 0.5,
          metalness: 0,
        },
      },
      objects: {
        "mesh-only": {
          id: "mesh-only",
          name: "Only",
          type: "mesh",
          parentId: null,
          visible: true,
          materialId: DEFAULT_MATERIAL_ID,
          geometry: { type: "box", width: 1, height: 1, depth: 1 },
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      },
      rootIds: ["mesh-only"],
    };
    const built = buildScene(document);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    built.data.setObjectMaterial("mesh-only", "mat-red");
    const mesh = built.data.getObject("mesh-only");
    if (!(mesh instanceof Mesh) || !(mesh.material instanceof MeshStandardMaterial)) {
      throw new Error("expected mesh");
    }
    expect(mesh.material.color.getHexString()).toBe("ff0000");
    const disposeSpy = vi.spyOn(MeshStandardMaterial.prototype, "dispose");
    built.data.dispose();
    expect(disposeSpy).toHaveBeenCalled();
  });

  it("migrated v1 primitives use default material appearance", () => {
    const loaded = deserializeScene(JSON.stringify(sceneWithPrimitivesFixture));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) {
      return;
    }
    const built = buildScene(loaded.data);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const box = built.data.getObject("mesh-box");
    if (!(box instanceof Mesh) || !(box.material instanceof MeshStandardMaterial)) {
      throw new Error("expected box mesh");
    }
    expect(box.material.color.getHexString()).toBe("b8b8b8");
    expect(box.material.metalness).toBeCloseTo(0.05);
    built.data.dispose();
  });

  it("addObject applies materialId on new meshes", () => {
    const built = buildScene(createDefaultScene());
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const extra = createPrimitiveObject("sphere", { name: "Extra" });
    built.data.addObject(extra);
    const mesh = built.data.getObject(extra.id);
    if (!(mesh instanceof Mesh) || !(mesh.material instanceof MeshStandardMaterial)) {
      throw new Error("expected mesh");
    }
    expect(mesh.material.color.getHexString()).toBe("b8b8b8");
    built.data.dispose();
  });
});