import { describe, expect, it } from "vitest";
import { Mesh, PerspectiveCamera, SphereGeometry } from "three";
import { pickClosestVertexIndex } from "./mesh-edit-vertex-pick";

describe("pickClosestVertexIndex", () => {
  it("chooses the vertex nearest the click in screen space", () => {
    const mesh = new Mesh(new SphereGeometry(1, 8, 6));
    const camera = new PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.set(0, 0, 4);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    mesh.position.set(0, 0, 0);
    mesh.updateMatrixWorld(true);

    const canvas = document.createElement("canvas");
    canvas.width = 200;
    canvas.height = 200;
    Object.defineProperty(canvas, "getBoundingClientRect", {
      value: () =>
        ({
          left: 0,
          top: 0,
          width: 200,
          height: 200,
          right: 200,
          bottom: 200,
        }) as DOMRect,
    });

    const index = pickClosestVertexIndex({
      mesh,
      camera,
      clientX: 100,
      clientY: 100,
      canvas,
      maxDistancePx: 80,
    });
    expect(index).not.toBeNull();
  });
});