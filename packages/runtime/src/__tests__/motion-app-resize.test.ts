import { deserializeScene } from "@motionforge/core";
import { sceneWithPrimitivesFixture } from "@motionforge/schema/fixtures";
import type { WebGLRenderer } from "three";
import { describe, expect, it, vi } from "vitest";
import { createMotionForgeApp } from "../motion-app.js";

function loadPrimitivesFixture() {
  const loaded = deserializeScene(JSON.stringify(sceneWithPrimitivesFixture));
  if (!loaded.ok) {
    throw new Error("fixture failed to load");
  }
  return loaded.data;
}

describe("createMotionForgeApp resize", () => {
  it("updates scene camera aspect when resize is called headless", async () => {
    const app = createMotionForgeApp();
    await app.loadDocument(loadPrimitivesFixture());
    const handle = app.getHandle();
    expect(handle).not.toBeNull();
    const setAspect = vi.spyOn(handle!, "setAspect");
    app.resize(800, 400);
    expect(setAspect).toHaveBeenCalledWith(2);
    setAspect.mockRestore();
    app.dispose();
  });

  it("does not call renderer.setSize when attached to an external render host", async () => {
    const app = createMotionForgeApp();
    const setSize = vi.fn();
    const renderer = {
      setSize,
      domElement: { clientWidth: 100, clientHeight: 100 },
    } as unknown as WebGLRenderer;
    await app.attachRenderHost({
      renderer,
      invalidate: () => undefined,
    });
    await app.loadDocument(loadPrimitivesFixture());
    const handle = app.getHandle();
    expect(handle).not.toBeNull();
    const setAspect = vi.spyOn(handle!, "setAspect");
    setSize.mockClear();
    app.resize(1280, 720);
    expect(setSize).not.toHaveBeenCalled();
    expect(setAspect).toHaveBeenCalledWith(1280 / 720);
    setAspect.mockRestore();
    app.dispose();
  });
});