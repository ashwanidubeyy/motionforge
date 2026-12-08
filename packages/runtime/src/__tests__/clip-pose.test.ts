import { sampleClip } from "@motionforge/animation";
import { createDefaultScene, createPrimitiveObject } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { describe, expect, it } from "vitest";
import { applyEvaluatedPose, buildScene, restoreRestPose } from "../index.js";

function animatedDocument(): SceneDocument {
  const base = createDefaultScene();
  const mesh = createPrimitiveObject("cube", { name: "Cube", parentId: null });
  base.objects[mesh.id] = mesh;
  base.rootIds = [mesh.id];
  const meshId = mesh.id;
  base.animations = {
    clipOrder: ["clip-1"],
    clips: {
      "clip-1": {
        id: "clip-1",
        name: "Move",
        duration: 2,
        loop: "none",
        tracks: {
          track: {
            id: "track",
            targetId: meshId,
            property: "position",
            keyframes: [
              {
                id: "k0",
                time: 0,
                value: { x: 0, y: 0, z: 0 },
                easing: "linear",
              },
              {
                id: "k1",
                time: 2,
                value: { x: 4, y: 0, z: 0 },
                easing: "linear",
              },
            ],
          },
        },
      },
    },
  };
  return base;
}

describe("clip pose application", () => {
  it("applies sampled pose and restores rest", () => {
    const document = animatedDocument();
    const built = buildScene(document);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const handle = built.data;
    const meshId = Object.keys(document.objects)[0];
    if (meshId === undefined) {
      return;
    }
    const clip = document.animations.clips["clip-1"];
    if (clip === undefined) {
      return;
    }
    const sample = sampleClip(clip, 1);
    applyEvaluatedPose(handle, document, sample);
    const object3D = handle.getObject(meshId);
    expect(object3D?.position.x).toBeCloseTo(2);
    restoreRestPose(handle, document, [meshId]);
    const mesh = document.objects[meshId];
    expect(mesh).toBeDefined();
    if (mesh === undefined) {
      return;
    }
    expect(object3D?.position.x).toBeCloseTo(mesh.transform.position.x);
    handle.dispose();
  });
});