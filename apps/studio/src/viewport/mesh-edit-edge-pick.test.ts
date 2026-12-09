import { describe, expect, it } from "vitest";
import { Mesh, PerspectiveCamera, BoxGeometry } from "three";
import { pickClosestEdgeKey } from "./mesh-edit-edge-pick";

describe("pickClosestEdgeKey", () => {
  it("returns an edge key near the projected box center", () => {
    const mesh = new Mesh(new BoxGeometry(1, 1, 1));
    const camera = new PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.set(0, 0, 3);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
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

    const key = pickClosestEdgeKey({
      mesh,
      camera,
      clientX: 100,
      clientY: 100,
      canvas,
      maxDistancePx: 120,
      bufferPositions: null,
    });
    expect(key).not.toBeNull();
  });
});