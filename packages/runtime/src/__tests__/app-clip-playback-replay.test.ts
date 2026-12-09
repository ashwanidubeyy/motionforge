import { createEmptyScene } from "@motionforge/schema";
import { describe, expect, it, vi } from "vitest";
import {
  advanceAppClipPlayback,
  createAppClipPlaybackPort,
  createEmptyAppClipPlaybackState,
} from "../app-clip-playback.js";
import { buildScene } from "../scene-manager.js";
import { RuntimeSceneHandle } from "../scene-handle.js";

describe("app clip playback replay", () => {
  it("playClip after a finished once clip restarts from time 0", () => {
    const document = createEmptyScene({ name: "replay" });
    const objectId = "obj-1";
    document.objects[objectId] = {
      id: objectId,
      name: "Box",
      type: "mesh",
      parentId: null,
      visible: true,
      materialId: Object.keys(document.materials)[0] ?? "material-default",
      geometry: { type: "box", width: 1, height: 1, depth: 1 },
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    document.rootIds = [objectId];
    const clipId = "clip-1";
    document.animations.clipOrder = [clipId];
    document.animations.clips[clipId] = {
      id: clipId,
      name: "Once",
      duration: 2,
      loop: "none",
      tracks: {
        t1: {
          id: "t1",
          targetId: objectId,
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
              value: { x: 0, y: 2, z: 0 },
              easing: "linear",
            },
          ],
        },
      },
    };

    const built = buildScene(document);
    expect(built.ok).toBe(true);
    if (!built.ok || !(built.data instanceof RuntimeSceneHandle)) {
      return;
    }

    const handle = built.data;
    const state = createEmptyAppClipPlaybackState();
    const onFrame = vi.fn();
    const port = createAppClipPlaybackPort(state, {
      getHandle: () => handle,
      getDocument: () => document,
      onFrame,
    });

    port.playClip(clipId);
    advanceAppClipPlayback(state, {
      getHandle: () => handle,
      getDocument: () => document,
      onFrame,
    }, 2);
    expect(state.playing).toBe(false);
    expect(state.timeSeconds).toBe(2);

    port.playClip(clipId);
    expect(state.timeSeconds).toBe(0);
    expect(state.playing).toBe(true);
  });
});