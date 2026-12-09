import { describe, expect, it } from "vitest";
import { BoxGeometry, Mesh, MeshBasicMaterial } from "three";
import {
  healUnexpandedBufferGeometry,
  meshGeometryFromMesh,
} from "./bake-mesh-geometry";

describe("meshGeometryFromMesh", () => {
  it("expands indexed box geometry so each triangle has dedicated vertices", () => {
    const geometry = new BoxGeometry(1, 1, 1);
    const mesh = new Mesh(geometry, new MeshBasicMaterial());
    const baked = meshGeometryFromMesh(mesh);
    expect(baked.type).toBe("buffer");
    if (baked.type !== "buffer") {
      return;
    }
    expect(baked.positions.length).toBe(36 * 3);
    expect(baked.positions.length % 9).toBe(0);
    mesh.geometry.dispose();
    mesh.material.dispose();
  });

  it("heals legacy 24-vertex box buffers saved without index expansion", () => {
    const geometry = new BoxGeometry(2, 3, 4);
    const mesh = new Mesh(geometry, new MeshBasicMaterial());
    const broken = meshGeometryFromMesh(mesh);
    expect(broken.type).toBe("buffer");
    if (broken.type !== "buffer") {
      return;
    }
    const collapsed: number[] = [];
    const position = geometry.attributes.position;
    if (position === undefined) {
      throw new Error("expected position attribute");
    }
    const source = position.array as Float32Array;
    for (let index = 0; index < source.length; index += 1) {
      collapsed[index] = source[index] ?? 0;
    }
    const healed = healUnexpandedBufferGeometry({
      type: "buffer",
      positions: collapsed,
    });
    expect(healed?.type).toBe("buffer");
    if (healed === null || healed.type !== "buffer") {
      return;
    }
    expect(healed.positions.length).toBe(36 * 3);
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
});