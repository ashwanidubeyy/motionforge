import { createEmptyScene } from "@motionforge/schema";
import { Group, Mesh, MeshStandardMaterial, BoxGeometry } from "three";
import { describe, expect, it, vi } from "vitest";
import { buildScene } from "../scene-manager.js";
import { hydrateSceneAssets } from "../scene-asset-hydrator.js";
import { RuntimeSceneHandle } from "../scene-handle.js";

describe("scene asset hydrator", () => {
  it("mounts a loaded model onto a model placeholder", async () => {
    const document = createEmptyScene({ name: "hydrate-test" });
    document.assetManifest = [{ id: "model-a", uri: "assets/test.glb" }];
    document.rootIds = [];
    document.objects = {};
    const materialId = Object.keys(document.materials)[0];
    if (materialId === undefined) {
      throw new Error("expected default material");
    }
    document.objects["hero"] = {
      id: "hero",
      name: "Hero",
      type: "model",
      parentId: null,
      visible: true,
      transform: {
        position: { x: 0, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
      assetId: "model-a",
      materialId,
    };
    document.rootIds = ["hero"];

    const built = buildScene(document);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    expect(built.data).toBeInstanceOf(RuntimeSceneHandle);

    const loaded = new Group();
    const mesh = new Mesh(
      new BoxGeometry(1, 1, 1),
      new MeshStandardMaterial({ color: 0xff0000 }),
    );
    mesh.name = "Hull";
    loaded.add(mesh);

    if (!(built.data instanceof RuntimeSceneHandle)) {
      throw new Error("expected RuntimeSceneHandle");
    }
    const handle = built.data;
    const hydrated = await hydrateSceneAssets(document, handle, {
      loadGltf: vi.fn().mockResolvedValue(loaded),
      loadTexture: vi.fn(),
    });
    expect(hydrated.ok).toBe(true);
    const object = handle.getObject("hero");
    expect(object).toBe(loaded);
    expect(object?.position.y).toBe(1);
  });
});