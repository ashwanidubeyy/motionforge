import { deserializeScene } from "@motionforge/core";
import { createEmptyScene, DEFAULT_MATERIAL_ID } from "@motionforge/schema";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  BufferGeometry,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  TorusGeometry,
} from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildScene } from "../scene-manager.js";
import type { SceneDocument } from "@motionforge/schema";

const halfPi = Math.PI / 2;

function countVerticesAtTorusTubeCrest(geometry: BufferGeometry, tube: number): number {
  const position = geometry.attributes.position;
  if (position === undefined) {
    return 0;
  }
  let maxZ = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i);
    if (z > maxZ) {
      maxZ = z;
    }
  }
  const epsilon = Math.max(tube * 0.02, 1e-6);
  let crestVertices = 0;
  for (let i = 0; i < position.count; i++) {
    if (position.getZ(i) >= maxZ - epsilon) {
      crestVertices++;
    }
  }
  return crestVertices;
}

function meshTransform() {
  return {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function documentWithCylinderAndTorus(): SceneDocument {
  const base = createEmptyScene({ name: "geo" });
  return {
    ...base,
    objects: {
      "mesh-cyl": {
        id: "mesh-cyl",
        name: "Cylinder",
        type: "mesh",
        parentId: null,
        visible: true,
        materialId: DEFAULT_MATERIAL_ID,
        geometry: {
          type: "cylinder",
          radiusTop: 1,
          radiusBottom: 1,
          height: 2,
          radialSegments: 16,
          heightSegments: 1,
        },
        transform: meshTransform(),
      },
      "mesh-torus": {
        id: "mesh-torus",
        name: "Ring",
        type: "mesh",
        parentId: null,
        visible: true,
        materialId: DEFAULT_MATERIAL_ID,
        geometry: {
          type: "torus",
          radius: 2,
          tube: 0.08,
          radialSegments: 8,
          tubularSegments: 24,
        },
        transform: {
          ...meshTransform(),
          rotation: { x: halfPi, y: 0, z: 0 },
        },
      },
    },
    rootIds: ["mesh-cyl", "mesh-torus"],
  };
}

function documentWithGroupChild(): SceneDocument {
  const base = createEmptyScene({ name: "group" });
  return {
    ...base,
    objects: {
      "grp-root": {
        id: "grp-root",
        name: "Assembly",
        type: "group",
        parentId: null,
        visible: true,
        transform: meshTransform(),
      },
      "mesh-child": {
        id: "mesh-child",
        name: "Child box",
        type: "mesh",
        parentId: "grp-root",
        visible: true,
        materialId: DEFAULT_MATERIAL_ID,
        geometry: { type: "box", width: 1, height: 1, depth: 1 },
        transform: meshTransform(),
      },
    },
    rootIds: ["grp-root"],
  };
}

describe("cylinder, torus, and groups", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("builds cone and capsule geometry from document fields", () => {
    const base = createEmptyScene({ name: "cone-capsule" });
    const document: SceneDocument = {
      ...base,
      objects: {
        "mesh-cone": {
          id: "mesh-cone",
          name: "Cone",
          type: "mesh",
          parentId: null,
          visible: true,
          materialId: DEFAULT_MATERIAL_ID,
          geometry: {
            type: "cone",
            radius: 0.5,
            height: 1,
            radialSegments: 12,
            heightSegments: 1,
          },
          transform: meshTransform(),
        },
        "mesh-capsule": {
          id: "mesh-capsule",
          name: "Capsule",
          type: "mesh",
          parentId: null,
          visible: true,
          materialId: DEFAULT_MATERIAL_ID,
          geometry: {
            type: "capsule",
            radius: 0.2,
            length: 0.6,
            capSegments: 4,
            radialSegments: 8,
          },
          transform: meshTransform(),
        },
      },
      rootIds: ["mesh-cone", "mesh-capsule"],
    };
    const built = buildScene(document);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const cone = built.data.getObject("mesh-cone");
    const capsule = built.data.getObject("mesh-capsule");
    if (!(cone instanceof Mesh) || !(capsule instanceof Mesh)) {
      throw new Error("expected meshes");
    }
    expect(cone.geometry).toBeInstanceOf(ConeGeometry);
    expect(capsule.geometry).toBeInstanceOf(CapsuleGeometry);
  });

  it("builds cylinder and torus geometry from document fields", () => {
    const built = buildScene(documentWithCylinderAndTorus());
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const cyl = built.data.getObject("mesh-cyl");
    const torus = built.data.getObject("mesh-torus");
    if (!(cyl instanceof Mesh) || !(torus instanceof Mesh)) {
      throw new Error("expected meshes");
    }
    expect(cyl.geometry).toBeInstanceOf(CylinderGeometry);
    expect(torus.geometry).toBeInstanceOf(TorusGeometry);
    expect(torus.rotation.x).toBeCloseTo(halfPi);
  });

  it("maps torus radialSegments and tubularSegments to TorusGeometry without swapping", () => {
    const radialSegments = 5;
    const tubularSegments = 32;
    const tube = 0.08;
    const base = createEmptyScene({ name: "torus-segments" });
    const document: SceneDocument = {
      ...base,
      objects: {
        "mesh-torus-probe": {
          id: "mesh-torus-probe",
          name: "Probe ring",
          type: "mesh",
          parentId: null,
          visible: true,
          materialId: DEFAULT_MATERIAL_ID,
          geometry: {
            type: "torus",
            radius: 2,
            tube,
            radialSegments,
            tubularSegments,
          },
          transform: meshTransform(),
        },
      },
      rootIds: ["mesh-torus-probe"],
    };

    const built = buildScene(document);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const mesh = built.data.getObject("mesh-torus-probe");
    if (!(mesh instanceof Mesh) || !(mesh.geometry instanceof TorusGeometry)) {
      throw new Error("expected torus mesh");
    }
    expect(mesh.geometry.parameters.radialSegments).toBe(radialSegments);
    expect(mesh.geometry.parameters.tubularSegments).toBe(tubularSegments);
    const position = mesh.geometry.attributes.position;
    if (position === undefined) {
      throw new Error("expected position attribute on torus geometry");
    }
    expect(position.count).toBe((radialSegments + 1) * (tubularSegments + 1));
    const crestVertices = countVerticesAtTorusTubeCrest(mesh.geometry, tube);
    expect(crestVertices).toBe(tubularSegments + 1);
    expect(crestVertices).not.toBe(radialSegments + 1);
    built.data.dispose();
  });

  it("parents a mesh under a document group", () => {
    const built = buildScene(documentWithGroupChild());
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const group = built.data.getObject("grp-root");
    const child = built.data.getObject("mesh-child");
    if (!(group instanceof Group) || !(child instanceof Mesh)) {
      throw new Error("expected group and child mesh");
    }
    expect(child.parent).toBe(group);
    expect(group.parent).toBe(built.data.scene);
  });

  it("disposes replaced geometry when swapping cylinder for a box", () => {
    const built = buildScene(documentWithCylinderAndTorus());
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const handle = built.data;
    const mesh = handle.getObject("mesh-cyl");
    if (!(mesh instanceof Mesh)) {
      throw new Error("expected cylinder mesh");
    }
    const disposeSpy = vi.spyOn(mesh.geometry, "dispose");
    handle.replaceObject({
      id: "mesh-cyl",
      name: "Box instead",
      type: "mesh",
      parentId: null,
      visible: true,
      materialId: DEFAULT_MATERIAL_ID,
      geometry: { type: "box", width: 1, height: 1, depth: 1 },
      transform: meshTransform(),
    });
    expect(disposeSpy).toHaveBeenCalledTimes(1);
    handle.dispose();
  });

  it("builds migrated showcase meshes when point lights are omitted", () => {
    const carPath = join(
      fileURLToPath(new URL(".", import.meta.url)),
      "../../../../examples/product-showcase/car.json",
    );
    const loaded = deserializeScene(readFileSync(carPath, "utf8"));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) {
      return;
    }
    const document = structuredClone(loaded.data);
    delete document.lights["light-blue"];
    delete document.lights["light-purple"];

    const built = buildScene(document);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    expect(built.data.objectMap.size).toBe(8);
    const platform = built.data.getObject("platform");
    const ring = built.data.getObject("neon-ring");
    const cabin = built.data.getObject("car-cabin");
    if (!(platform instanceof Mesh) || !(ring instanceof Mesh)) {
      throw new Error("expected platform and ring meshes");
    }
    expect(platform.geometry).toBeInstanceOf(CylinderGeometry);
    expect(ring.geometry).toBeInstanceOf(TorusGeometry);
    const body = built.data.getObject("car-body");
    if (!(body instanceof Mesh) || !(cabin instanceof Mesh)) {
      throw new Error("expected body and cabin");
    }
    expect(cabin.parent).toBe(body);

    const disposeGeometry = vi.spyOn(BufferGeometry.prototype, "dispose");
    built.data.removeObject("wheel-front-left");
    expect(disposeGeometry).toHaveBeenCalled();
    built.data.dispose();
  });
});