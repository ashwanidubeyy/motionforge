import { describe, expect, it } from "vitest";
import { createEmptyScene } from "@motionforge/schema";
import { buildScene } from "../scene-manager.js";
import { ParticleBurstRunner } from "../particle-burst-runner.js";

describe("ParticleBurstRunner", () => {
  it("spawns and disposes burst points", () => {
    const document = createEmptyScene({ name: "particles" });
    const objectId = crypto.randomUUID();
    const materialId = Object.keys(document.materials)[0];
    if (materialId === undefined) {
      throw new Error("missing material");
    }
    document.objects[objectId] = {
      id: objectId,
      name: "Host",
      type: "mesh",
      parentId: null,
      visible: true,
      materialId,
      geometry: { type: "box", width: 1, height: 1, depth: 1 },
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    document.rootIds = [objectId];
    const systemId = "burst-1";
    document.effects.particleSystems[systemId] = {
      id: systemId,
      name: "Burst",
      hostObjectId: objectId,
      preset: {
        kind: "burst",
        count: 8,
        lifetime: 0.5,
        initialSpeed: 2,
        color: "#ff00aa",
      },
    };
    const built = buildScene(document);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const runner = new ParticleBurstRunner(built.data, document);
    runner.triggerBurst(systemId);
    const host = built.data.getObject(objectId);
    expect(host?.children.length).toBeGreaterThan(0);
    runner.step(10);
    runner.dispose();
    expect(host?.children.length).toBe(0);
    built.data.dispose();
  });
});