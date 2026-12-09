import { describe, expect, it } from "vitest";
import RAPIER from "@dimforge/rapier3d-compat";
import { createEmptyScene } from "@motionforge/schema";
import { buildScene } from "../scene-manager.js";
import { PhysicsWorld } from "../physics-world.js";

describe("PhysicsWorld", () => {
  it("steps dynamic body and disposes world", async () => {
    await RAPIER.init();
    const document = createEmptyScene({ name: "physics" });
    document.physics.enabled = true;
    const objectId = crypto.randomUUID();
    const materialId = Object.keys(document.materials)[0];
    if (materialId === undefined) {
      throw new Error("missing material");
    }
    document.objects[objectId] = {
      id: objectId,
      name: "Ball",
      type: "mesh",
      parentId: null,
      visible: true,
      materialId,
      geometry: { type: "sphere", radius: 0.5 },
      rigidBody: { type: "dynamic", collider: "sphere" },
      transform: {
        position: { x: 0, y: 3, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    document.rootIds = [objectId];
    const built = buildScene(document);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const world = PhysicsWorld.create(document, built.data, RAPIER);
    expect(world).not.toBeNull();
    const object3D = built.data.getObject(objectId);
    expect(object3D).toBeDefined();
    const yBefore = object3D?.position.y ?? 0;
    for (let step = 0; step < 30; step += 1) {
      world?.step(1 / 60, built.data);
    }
    const yAfter = object3D?.position.y ?? 0;
    expect(yAfter).toBeLessThan(yBefore);
    world?.dispose();
    built.data.dispose();
  });
});