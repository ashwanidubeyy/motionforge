import { createDefaultScene, createPrimitiveObject } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { describe, expect, it } from "vitest";
import {
  createAddKeyframeCommand,
  createAddTrackCommand,
  createCreateClipCommand,
} from "./create-animation-command.js";
import { createEditorHistory, execute, undo } from "./history.js";

function sceneWithMesh(): SceneDocument {
  const document = createDefaultScene();
  const mesh = createPrimitiveObject("cube", { name: "Cube", parentId: null });
  document.objects[mesh.id] = mesh;
  document.rootIds = [mesh.id];
  return document;
}

describe("animation editor history", () => {
  it("adds a keyframe and undoes it", () => {
    let history = createEditorHistory(sceneWithMesh(), () => "2026-01-02T00:00:00.000Z");
    const clipDraft = createCreateClipCommand(history.document, {
      id: "clip-1",
      name: "Clip",
      duration: 5,
      loop: "none",
      tracks: {},
    });
    expect(clipDraft.ok).toBe(true);
    if (!clipDraft.ok) {
      return;
    }
    const withClip = execute(history, clipDraft.data);
    expect(withClip.ok).toBe(true);
    if (!withClip.ok) {
      return;
    }
    history = withClip.data;
    const meshId = history.document.rootIds[0];
    if (meshId === undefined) {
      return;
    }
    const trackDraft = createAddTrackCommand(history.document, "clip-1", {
      id: "track-1",
      targetId: meshId,
      property: "position",
      keyframes: [],
    });
    expect(trackDraft.ok).toBe(true);
    if (!trackDraft.ok) {
      return;
    }
    const withTrack = execute(history, trackDraft.data);
    expect(withTrack.ok).toBe(true);
    if (!withTrack.ok) {
      return;
    }
    history = withTrack.data;
    const keyDraft = createAddKeyframeCommand(history.document, "clip-1", "track-1", {
      id: "key-1",
      time: 1,
      value: { x: 2, y: 0, z: 0 },
      easing: "linear",
    });
    expect(keyDraft.ok).toBe(true);
    if (!keyDraft.ok) {
      return;
    }
    const withKey = execute(history, keyDraft.data);
    expect(withKey.ok).toBe(true);
    if (!withKey.ok) {
      return;
    }
    history = withKey.data;
    expect(
      history.document.animations.clips["clip-1"]?.tracks["track-1"]?.keyframes,
    ).toHaveLength(1);
    const undone = undo(history);
    expect(undone.ok).toBe(true);
    if (!undone.ok) {
      return;
    }
    expect(
      undone.data.document.animations.clips["clip-1"]?.tracks["track-1"]?.keyframes,
    ).toHaveLength(0);
  });
});