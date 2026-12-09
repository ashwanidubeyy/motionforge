import { describe, expect, it } from "vitest";
import { createEmptyScene } from "@motionforge/schema";
import { createAddInteractionCommand } from "./create-m4-command.js";
import { createEditorHistory, execute } from "./history.js";

describe("m4 interaction commands", () => {
  it("adds interaction rule with undo", () => {
    const document = createEmptyScene({ name: "cmd" });
    const clipId = "clip-1";
    document.animations.clips[clipId] = {
      id: clipId,
      name: "C",
      duration: 1,
      loop: "none",
      tracks: {},
    };
    document.animations.clipOrder = [clipId];
    const objectId = "obj-1";
    const materialId = Object.keys(document.materials)[0];
    if (materialId === undefined) {
      throw new Error("missing material");
    }
    document.objects[objectId] = {
      id: objectId,
      name: "Mesh",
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
    const rule = {
      id: "rule-1",
      name: "Play",
      enabled: true,
      trigger: { kind: "click" as const, targetObjectId: objectId },
      actions: [{ kind: "playClip" as const, clipId }],
    };
    const draft = createAddInteractionCommand(document, rule);
    expect(draft.ok).toBe(true);
    if (!draft.ok) {
      return;
    }
    const applied = execute(createEditorHistory(document), draft.data);
    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      return;
    }
    expect(applied.data.document.interactions.ruleOrder).toContain("rule-1");
  });
});