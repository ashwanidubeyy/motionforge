import {
  createEmptyScene,
  DEFAULT_MATERIAL_ID,
  type MeshObject,
} from "@motionforge/schema";
import { describe, expect, it } from "vitest";
import { applyCommand } from "./apply-command.js";
import { createSetPivotOffsetCommand } from "./create-command.js";

function mesh(id: string): MeshObject {
  return {
    id,
    name: id,
    parentId: null,
    type: "mesh",
    materialId: DEFAULT_MATERIAL_ID,
    visible: true,
    geometry: { type: "box", width: 1, height: 1, depth: 1 },
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

const stamp = {
  before: "2026-01-01T00:00:00.000Z",
  after: "2026-01-02T00:00:00.000Z",
};

describe("createSetPivotOffsetCommand", () => {
  it("writes and clears pivotOffset with undo", () => {
    const base = createEmptyScene({ name: "pivot" });
    const baseDocument = {
      ...base,
      objects: { mesh1: mesh("mesh1") },
      rootIds: ["mesh1"],
    };
    const draft = createSetPivotOffsetCommand(baseDocument, "mesh1", {
      x: 0.5,
      y: 0,
      z: 0,
    });
    expect(draft.ok).toBe(true);
    if (!draft.ok) {
      return;
    }
    const doc = structuredClone(baseDocument);
    const applied = applyCommand(
      doc,
      { ...draft.data, updatedAt: stamp },
      "do",
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      return;
    }
    expect(applied.data.objects.mesh1?.pivotOffset).toEqual({
      x: 0.5,
      y: 0,
      z: 0,
    });
    const undone = applyCommand(
      applied.data,
      { ...draft.data, updatedAt: stamp },
      "undo",
    );
    expect(undone.ok).toBe(true);
    if (!undone.ok) {
      return;
    }
    expect(undone.data.objects.mesh1?.pivotOffset).toBeUndefined();
  });
});