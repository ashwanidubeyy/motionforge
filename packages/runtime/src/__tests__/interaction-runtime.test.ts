import { describe, expect, it, vi } from "vitest";
import { createEmptyScene } from "@motionforge/schema";
import { buildScene } from "../scene-manager.js";
import type { ClipPlaybackPort } from "../clip-playback-port.js";
import { InteractionRuntime } from "../interaction-runtime.js";
import { ParticleBurstRunner } from "../particle-burst-runner.js";

function createPlaybackMock(): ClipPlaybackPort {
  const playClip = vi.fn<(clipId: string) => void>();
  return {
    playClip,
    pauseClip: vi.fn(),
    stopClip: vi.fn(),
    toggleClip: vi.fn(),
    setClipTime: vi.fn(),
    isClipPlaying: vi.fn(() => false),
  };
}

describe("InteractionRuntime", () => {
  it("dispatches playClip on click trigger", () => {
    const document = createEmptyScene({ name: "interactions" });
    const clipId = "clip-test";
    document.animations.clips[clipId] = {
      id: clipId,
      name: "Test",
      duration: 2,
      loop: "none",
      tracks: {},
    };
    document.animations.clipOrder = [clipId];
    const objectId = crypto.randomUUID();
    document.objects[objectId] = {
      id: objectId,
      name: "Cube",
      type: "mesh",
      parentId: null,
      visible: true,
      materialId: Object.keys(document.materials)[0] ?? "mat",
      geometry: { type: "box", width: 1, height: 1, depth: 1 },
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    document.rootIds = [objectId];
    const ruleId = "rule-click";
    document.interactions = {
      ruleOrder: [ruleId],
      rules: {
        [ruleId]: {
          id: ruleId,
          name: "Click play",
          enabled: true,
          trigger: { kind: "click", targetObjectId: objectId },
          actions: [{ kind: "playClip", clipId }],
        },
      },
    };
    const built = buildScene(document);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const playClip = vi.fn<(clipId: string) => void>();
    const playback: ClipPlaybackPort = {
      playClip,
      pauseClip: vi.fn(),
      stopClip: vi.fn(),
      toggleClip: vi.fn(),
      setClipTime: vi.fn(),
      isClipPlaying: vi.fn(() => false),
    };
    const runtime = new InteractionRuntime({
      document,
      handle: built.data,
      playback,
      particles: new ParticleBurstRunner(built.data, document),
    });
    runtime.handlePointerEvent("click", objectId);
    expect(playClip).toHaveBeenCalledWith(clipId);
    runtime.dispose();
    built.data.dispose();
  });

  it("skips disabled rules", () => {
    const document = createEmptyScene({ name: "disabled" });
    const ruleId = "rule-off";
    document.interactions = {
      ruleOrder: [ruleId],
      rules: {
        [ruleId]: {
          id: ruleId,
          name: "Off",
          enabled: false,
          trigger: { kind: "sceneLoad" },
          actions: [{ kind: "playClip", clipId: "missing" }],
        },
      },
    };
    const built = buildScene(document);
    expect(built.ok).toBe(true);
    if (!built.ok) {
      return;
    }
    const playback = createPlaybackMock();
    const runtime = new InteractionRuntime({
      document,
      handle: built.data,
      playback,
      particles: new ParticleBurstRunner(built.data, document),
    });
    runtime.mount();
    expect(playback.playClip).not.toHaveBeenCalled();
    runtime.dispose();
    built.data.dispose();
  });
});