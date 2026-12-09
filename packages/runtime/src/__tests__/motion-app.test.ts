import { deserializeScene } from "@motionforge/core";
import { sceneWithPrimitivesFixture } from "@motionforge/schema/fixtures";
import { describe, expect, it, vi } from "vitest";
import { Mesh, MeshStandardMaterial } from "three";
import { createMotionForgeApp } from "../motion-app.js";

function loadPrimitivesFixture() {
  const loaded = deserializeScene(JSON.stringify(sceneWithPrimitivesFixture));
  if (!loaded.ok) {
    throw new Error("fixture failed to load");
  }
  return loaded.data;
}

describe("createMotionForgeApp", () => {
  it("loads a document headless and disposes GPU resources", async () => {
    const app = createMotionForgeApp();
    const ok = await app.loadDocument(loadPrimitivesFixture());
    expect(ok).toBe(true);
    const handle = app.getHandle();
    expect(handle).not.toBeNull();
    const mesh = handle?.getObject("mesh-box");
    expect(mesh).toBeInstanceOf(Mesh);
    app.dispose();
    expect(app.getHandle()).toBeNull();
  });

  it("reports deserialize errors via onError", async () => {
    const errors: Array<{ path: string; message: string }> = [];
    const app = createMotionForgeApp({
      onError: (reported) => {
        errors.push(...reported);
      },
    });
    const ok = await app.loadJson("{not-json");
    expect(ok).toBe(false);
    expect(errors.length).toBeGreaterThan(0);
    app.dispose();
  });

  it("ticks clip playback without throwing when headless", async () => {
    const app = createMotionForgeApp();
    await app.loadDocument(loadPrimitivesFixture());
    app.playClip();
    app.tick(1 / 60, 16.67);
    app.pauseClip();
    app.stopClip();
    app.dispose();
  });

  it("dispose is safe to call twice", async () => {
    const app = createMotionForgeApp();
    await app.loadDocument(loadPrimitivesFixture());
    const materialDispose = vi.spyOn(MeshStandardMaterial.prototype, "dispose");
    app.dispose();
    app.dispose();
    expect(materialDispose).toHaveBeenCalled();
    materialDispose.mockRestore();
  });
});