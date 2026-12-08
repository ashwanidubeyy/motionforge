import { deserializeScene } from "@motionforge/core";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Mesh, MeshStandardMaterial, TorusGeometry } from "three";
import { describe, expect, it } from "vitest";
import { buildScene } from "../scene-manager.js";

const v2TargetPath = join(
  fileURLToPath(new URL(".", import.meta.url)),
  "../../../../examples/product-showcase/scene.v2-target.json",
);

describe("product showcase acceptance (runtime)", () => {
  it("builds scene.v2-target.json with palette materials on meshes", () => {
    const loaded = deserializeScene(readFileSync(v2TargetPath, "utf8"));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) {
      return;
    }
    const built = buildScene(loaded.data);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const platform = built.data.getObject("platform");
    const body = built.data.getObject("car-body");
    const ring = built.data.getObject("neon-ring");
    if (
      !(platform instanceof Mesh) ||
      !(body instanceof Mesh) ||
      !(ring instanceof Mesh) ||
      !(platform.material instanceof MeshStandardMaterial) ||
      !(body.material instanceof MeshStandardMaterial) ||
      !(ring.material instanceof MeshStandardMaterial)
    ) {
      throw new Error("expected showcase meshes");
    }
    expect(platform.material.color.getHexString()).toBe("2a3350");
    expect(platform.material.metalness).toBe(0.15);
    expect(platform.material.roughness).toBe(0.5);
    expect(body.material.color.getHexString()).toBe("3a4a7a");
    expect(body.material.metalness).toBe(0.2);
    expect(body.material.roughness).toBe(0.4);
    expect(ring.material.emissive.getHexString()).toBe("176bff");
    expect(ring.material.emissiveIntensity).toBe(2.5);
    if (!(ring.geometry instanceof TorusGeometry)) {
      throw new Error("expected torus geometry on neon ring");
    }
    expect(ring.geometry.parameters.radialSegments).toBe(12);
    expect(ring.geometry.parameters.tubularSegments).toBe(64);
    const wheels = [
      built.data.getObject("wheel-front-left"),
      built.data.getObject("wheel-rear-right"),
    ];
    for (const wheel of wheels) {
      if (!(wheel instanceof Mesh) || !(wheel.material instanceof MeshStandardMaterial)) {
        throw new Error("expected wheel mesh");
      }
      expect(wheel.material.color.getHexString()).toBe("15151c");
      expect(wheel.material.metalness).toBe(0.1);
      expect(wheel.material.roughness).toBe(0.7);
    }
    const w0 = wheels[0];
    const w1 = wheels[1];
    if (w0 instanceof Mesh && w1 instanceof Mesh) {
      expect(w0.material).toBe(w1.material);
    }
    built.data.dispose();
  });
});