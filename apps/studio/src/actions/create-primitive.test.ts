import { createDefaultScene } from "@motionforge/core";
import { validateSceneDocument } from "@motionforge/schema";
import { describe, expect, it } from "vitest";
import { allocatePrimitiveName } from "./primitive-naming";
import { createPrimitiveInDocument } from "./create-primitive";

describe("createPrimitiveInDocument", () => {
  it("adds a sphere with a valid document", () => {
    const result = createPrimitiveInDocument(createDefaultScene(), "sphere");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(validateSceneDocument(result.data).ok).toBe(true);
      const object = Object.values(result.data.objects)[0];
      expect(object?.type).toBe("mesh");
      if (object?.type === "mesh") {
        expect(object.geometry.type).toBe("sphere");
      }
    }
  });

  it("adds a cube and a plane with distinct geometry kinds", () => {
    let document = createDefaultScene();
    const cube = createPrimitiveInDocument(document, "cube");
    expect(cube.ok).toBe(true);
    if (!cube.ok) {
      return;
    }
    document = cube.data;
    const plane = createPrimitiveInDocument(document, "plane");
    expect(plane.ok).toBe(true);
    if (plane.ok) {
      const kinds = Object.values(plane.data.objects)
        .filter((object) => object.type === "mesh")
        .map((object) => object.geometry.type);
      expect(kinds).toContain("box");
      expect(kinds).toContain("plane");
    }
  });

  it("adds cylinder and torus meshes that validate as schema v2", () => {
    const cylinder = createPrimitiveInDocument(createDefaultScene(), "cylinder");
    expect(cylinder.ok).toBe(true);
    if (!cylinder.ok) {
      return;
    }
    const cylMesh = Object.values(cylinder.data.objects).find(
      (object) => object.type === "mesh",
    );
    expect(cylMesh?.type).toBe("mesh");
    if (cylMesh?.type === "mesh") {
      expect(cylMesh.geometry.type).toBe("cylinder");
      if (cylMesh.geometry.type === "cylinder") {
        expect(cylMesh.geometry.height).toBeGreaterThan(0);
      }
      expect(cylMesh.materialId).toBeDefined();
    }
    expect(validateSceneDocument(cylinder.data).ok).toBe(true);

    const torus = createPrimitiveInDocument(cylinder.data, "torus");
    expect(torus.ok).toBe(true);
    if (!torus.ok) {
      return;
    }
    const torusMesh = Object.values(torus.data.objects).find(
      (object) =>
        object.type === "mesh" && object.geometry.type === "torus",
    );
    expect(torusMesh?.type).toBe("mesh");
    if (torusMesh?.type === "mesh") {
      expect(torusMesh.transform.rotation.x).toBeCloseTo(Math.PI / 2);
    }
    expect(validateSceneDocument(torus.data).ok).toBe(true);
  });

  it("assigns unique readable names and ids across repeated adds", () => {
    let document = createDefaultScene();
    for (let index = 0; index < 3; index += 1) {
      const result = createPrimitiveInDocument(document, "sphere");
      expect(result.ok).toBe(true);
      if (!result.ok) {
        return;
      }
      document = result.data;
    }
    const names = Object.values(document.objects).map((object) => object.name);
    const ids = Object.keys(document.objects);
    expect(names).toEqual(["Sphere", "Sphere 2", "Sphere 3"]);
    expect(new Set(ids).size).toBe(3);
  });
});

describe("allocatePrimitiveName", () => {
  it("uses base name then numbered suffixes", () => {
    let document = createDefaultScene();
    expect(allocatePrimitiveName(document, "cube")).toBe("Cube");
    const added = createPrimitiveInDocument(document, "cube");
    expect(added.ok).toBe(true);
    if (added.ok) {
      document = added.data;
      expect(allocatePrimitiveName(document, "cube")).toBe("Cube 2");
    }
  });
});