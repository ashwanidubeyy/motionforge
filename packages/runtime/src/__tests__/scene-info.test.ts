import { describe, expect, it } from "vitest";
import {
  formatSceneInfo,
  type SceneInfoSnapshot,
} from "../../harness/scene-info.js";

describe("formatSceneInfo", () => {
  it("renders object count, objects, camera, and lights as plain text", () => {
    const snapshot: SceneInfoSnapshot = {
      objectCount: 2,
      objects: [
        { id: "mesh-a", name: "Alpha" },
        { id: "mesh-b", name: "Beta" },
      ],
      camera: {
        fov: 45,
        near: 0.1,
        far: 500,
        position: { x: 3, y: 2, z: 5 },
      },
      lights: [
        { type: "ambient", intensity: 0.35 },
        { type: "directional", intensity: 1.2 },
      ],
    };

    const text = formatSceneInfo(snapshot);

    expect(text).toContain("Objects: 2");
    expect(text).toContain("• Alpha (mesh-a)");
    expect(text).toContain("• Beta (mesh-b)");
    expect(text).toContain("Camera (active)");
    expect(text).toContain("fov 45, near 0.1, far 500");
    expect(text).toContain("position (3, 2, 5)");
    expect(text).toContain("ambient, intensity 0.35");
    expect(text).toContain("directional, intensity 1.2");
  });
});