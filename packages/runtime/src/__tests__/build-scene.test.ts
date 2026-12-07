import {
  createDefaultScene,
  createPrimitiveObject,
  deserializeScene,
  serializeScene,
} from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { sceneWithPrimitivesFixture } from "@motionforge/schema/fixtures";
import {
  AmbientLight,
  BoxGeometry,
  BufferGeometry,
  Color,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
} from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildScene } from "../scene-manager.js";

function validatedPrimitivesDocument(): SceneDocument {
  const result = deserializeScene(JSON.stringify(sceneWithPrimitivesFixture));
  if (!result.ok) {
    throw new Error("fixture should be valid");
  }
  return result.data;
}

function assertBuildOk(document: SceneDocument) {
  const built = buildScene(document);
  expect(built.ok).toBe(true);
  if (!built.ok) {
    throw new Error("expected successful build");
  }
  return built;
}

describe("buildScene", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("loads the shared fixture and maps document data to the Three.js scene", () => {
    const document = validatedPrimitivesDocument();
    const { data: handle } = assertBuildOk(document);

    expect(handle.objectMap.size).toBe(3);
    expect(handle.getObject("mesh-missing")).toBeUndefined();

    const box = handle.getObject("mesh-box");
    const sphere = handle.getObject("mesh-sphere");
    const plane = handle.getObject("mesh-plane");
    if (!(box instanceof Mesh) || !(sphere instanceof Mesh) || !(plane instanceof Mesh)) {
      throw new Error("expected mesh objects");
    }

    expect(box.name).toBe("Box");
    expect(sphere.name).toBe("Sphere");
    expect(plane.name).toBe("Ground");
    expect(box.geometry).toBeInstanceOf(BoxGeometry);
    expect(sphere.geometry).toBeInstanceOf(SphereGeometry);
    expect(plane.geometry).toBeInstanceOf(PlaneGeometry);
    expect(box.visible).toBe(true);
    expect(sphere.visible).toBe(true);
    expect(plane.visible).toBe(true);

    const boxDoc = document.objects["mesh-box"];
    const sphereDoc = document.objects["mesh-sphere"];
    const planeDoc = document.objects["mesh-plane"];
    if (boxDoc === undefined || sphereDoc === undefined || planeDoc === undefined) {
      throw new Error("fixture objects missing");
    }

    expect(box.position.x).toBeCloseTo(boxDoc.transform.position.x);
    expect(box.scale.y).toBeCloseTo(boxDoc.transform.scale.y);
    expect(box.rotation.y).toBeCloseTo(boxDoc.transform.rotation.y);
    expect(sphere.position.y).toBeCloseTo(sphereDoc.transform.position.y);
    expect(plane.rotation.x).toBeCloseTo(planeDoc.transform.rotation.x);

    for (const rootId of document.rootIds) {
      expect(handle.getObject(rootId)?.parent).toBe(handle.scene);
    }

    expect(handle.camera.fov).toBe(document.cameras["cam-main"]?.fov);
    expect(handle.camera.near).toBe(document.cameras["cam-main"]?.near);
    expect(handle.camera.far).toBe(document.cameras["cam-main"]?.far);
    expect(handle.camera.position.x).toBeCloseTo(3);

    const ambientDoc = document.lights["light-ambient"];
  const directionalDoc = document.lights["light-sun"];
    const ambient = handle.scene.children.find(
      (child) => child instanceof AmbientLight,
    );
    const directional = handle.scene.children.find(
      (child) => child instanceof DirectionalLight,
    );
    if (!(ambient instanceof AmbientLight) || !(directional instanceof DirectionalLight)) {
      throw new Error("expected lights on scene");
    }
    expect(ambient.intensity).toBe(ambientDoc?.intensity);
    expect(directional.intensity).toBe(directionalDoc?.intensity);

    const background = handle.scene.background;
    expect(background).toBeInstanceOf(Color);
    if (!(background instanceof Color)) {
      throw new Error("expected color background");
    }
    expect(background.getHexString()).toBe(
      document.settings.backgroundColor.replace("#", ""),
    );
  });

  it("applyTransform updates only the target object without new geometries or materials", () => {
    const { data: handle } = assertBuildOk(validatedPrimitivesDocument());
    const mesh = handle.getObject("mesh-box");
    if (!(mesh instanceof Mesh)) {
      throw new Error("expected box mesh");
    }
    const geometryBefore = mesh.geometry as BufferGeometry;
    const materialBefore = mesh.material as MeshStandardMaterial;
    const mapSizeBefore = handle.objectMap.size;

    handle.applyTransform("mesh-box", {
      position: { x: 9, y: 8, z: 7 },
      rotation: { x: 0.1, y: 0.2, z: 0.3 },
      scale: { x: 2, y: 2, z: 2 },
    });

    expect(mesh.position.x).toBe(9);
    expect(mesh.geometry).toBe(geometryBefore);
    expect(mesh.material).toBe(materialBefore);
    expect(handle.objectMap.size).toBe(mapSizeBefore);
  });

  it("addObject and removeObject keep objectMap consistent", () => {
    const { data: handle } = assertBuildOk(validatedPrimitivesDocument());
    const extra = createPrimitiveObject(
      "sphere",
      { name: "Extra" },
      { idGenerator: () => "mesh-extra", clock: () => "2026-01-01T00:00:00.000Z" },
    );
    handle.addObject(extra);
    expect(handle.objectMap.has("mesh-extra")).toBe(true);
    handle.removeObject("mesh-extra");
    expect(handle.objectMap.has("mesh-extra")).toBe(false);
    expect(handle.getObject("mesh-extra")).toBeUndefined();
  });

  it("removeObject removes descendant meshes and disposes their geometries", () => {
    const base = createDefaultScene({
      idGenerator: () => "scene-id",
      clock: () => "2026-01-01T00:00:00.000Z",
    });
    const { data: handle } = assertBuildOk(base);
    const parent = createPrimitiveObject(
      "cube",
      { name: "Parent" },
      { idGenerator: () => "parent-id", clock: () => "2026-01-01T00:00:00.000Z" },
    );
    const child = createPrimitiveObject(
      "sphere",
      { name: "Child", parentId: "parent-id" },
      { idGenerator: () => "child-id", clock: () => "2026-01-01T00:00:00.000Z" },
    );
    handle.addObject(parent);
    handle.addObject(child);
    const disposeGeometry = vi.spyOn(BufferGeometry.prototype, "dispose");

    handle.removeObject("parent-id");

    expect(handle.objectMap.has("parent-id")).toBe(false);
    expect(handle.objectMap.has("child-id")).toBe(false);
    expect(disposeGeometry).toHaveBeenCalledTimes(2);
  });

  it("removeObject disposes only removed geometry and not the shared material", () => {
    const { data: handle } = assertBuildOk(validatedPrimitivesDocument());
    const disposeGeometry = vi.spyOn(BufferGeometry.prototype, "dispose");
    const disposeMaterial = vi.spyOn(MeshStandardMaterial.prototype, "dispose");

    handle.removeObject("mesh-box");

    expect(disposeGeometry).toHaveBeenCalledTimes(1);
    expect(disposeMaterial).toHaveBeenCalledTimes(0);
    expect(handle.objectMap.has("mesh-box")).toBe(false);
  });

  it("dispose releases each geometry and the shared material once; second dispose is safe", () => {
    const { data: handle } = assertBuildOk(validatedPrimitivesDocument());
    const disposeGeometry = vi.spyOn(BufferGeometry.prototype, "dispose");
    const disposeMaterial = vi.spyOn(MeshStandardMaterial.prototype, "dispose");

    handle.dispose();

    expect(disposeGeometry).toHaveBeenCalledTimes(3);
    expect(disposeMaterial).toHaveBeenCalledTimes(1);
    expect(handle.objectMap.size).toBe(0);

    const callsAfterFirst = {
      geometry: disposeGeometry.mock.calls.length,
      material: disposeMaterial.mock.calls.length,
    };

    expect(() => {
      handle.dispose();
    }).not.toThrow();

    expect(disposeGeometry.mock.calls.length).toBe(callsAfterFirst.geometry);
    expect(disposeMaterial.mock.calls.length).toBe(callsAfterFirst.material);
  });

  it("after dispose, reads and mutators are no-ops and do not throw", () => {
    const { data: handle } = assertBuildOk(validatedPrimitivesDocument());
    handle.dispose();

    expect(handle.getObject("mesh-box")).toBeUndefined();
    expect(() => {
      handle.applyTransform("mesh-box", {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      });
    }).not.toThrow();

    const sizeBefore = handle.objectMap.size;
    expect(() => {
      handle.removeObject("mesh-sphere");
    }).not.toThrow();
    expect(handle.objectMap.size).toBe(sizeBefore);

    const extra = createPrimitiveObject(
      "plane",
      { name: "After dispose" },
      { idGenerator: () => "late-id", clock: () => "2026-01-01T00:00:00.000Z" },
    );
    expect(() => {
      handle.addObject(extra);
    }).not.toThrow();
    expect(handle.objectMap.size).toBe(sizeBefore);
  });

  it("round-trips through core serialize and deserialize before building", () => {
    const ids = ["scene-round", "mesh-a", "mesh-b"];
    let idIndex = 0;
    const deps = {
      idGenerator: () => ids[idIndex++] ?? `id-fallback-${String(idIndex)}`,
      clock: () => "2026-06-01T12:00:00.000Z",
    };
    const base = createDefaultScene(deps);
    const cube = createPrimitiveObject("cube", { name: "Cube" }, deps);
    const sphere = createPrimitiveObject("sphere", { name: "Sphere" }, deps);
    const document: SceneDocument = {
      ...base,
      objects: {
        [cube.id]: cube,
        [sphere.id]: sphere,
      },
      rootIds: [cube.id, sphere.id],
    };

    const serialized = serializeScene(document);
    const deserialized = deserializeScene(serialized.ok ? serialized.data : "");
    expect(deserialized.ok).toBe(true);
    if (!deserialized.ok) {
      return;
    }

    const built = buildScene(deserialized.data);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    expect(built.data.objectMap.size).toBe(2);
    expect(built.data.getObject(cube.id)?.name).toBe("Cube");
    expect(built.data.getObject(sphere.id)?.name).toBe("Sphere");
  });

  it("returns a typed error for unsupported camera and light types without throwing", () => {
    const document = structuredClone(validatedPrimitivesDocument());
    const camera = document.cameras[document.activeCameraId] as {
      type: string;
    };
    camera.type = "orthographic";

    expect(() => buildScene(document)).not.toThrow();
    const cameraResult = buildScene(document);
    expect(cameraResult.ok).toBe(false);

    const lightDocument = structuredClone(validatedPrimitivesDocument());
    lightDocument.lights["light-unknown"] = {
      id: "light-unknown",
      type: "hemisphere",
      color: "#ffffff",
      intensity: 1,
      position: { x: 0, y: 0, z: 0 },
    } as unknown as (typeof lightDocument.lights)[string];

    expect(() => buildScene(lightDocument)).not.toThrow();
    const lightResult = buildScene(lightDocument);
    expect(lightResult.ok).toBe(false);
    if (lightResult.ok) {
      return;
    }
    expect(
      lightResult.errors.some((issue) => issue.path.includes("lights")),
    ).toBe(true);
  });
});