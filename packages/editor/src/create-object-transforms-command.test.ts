import { createEmptyScene, DEFAULT_MATERIAL_ID } from "@motionforge/schema";
import { describe, expect, it } from "vitest";
import { applyCommand } from "./apply-command.js";
import { createApplyObjectTransformsCommand } from "./create-object-transforms-command.js";
import type { MeshObject } from "@motionforge/schema";

function mesh(id: string, x: number): MeshObject {
  return {
    id,
    name: id,
    parentId: null,
    type: "mesh",
    materialId: DEFAULT_MATERIAL_ID,
    visible: true,
    geometry: { type: "box", width: 1, height: 1, depth: 1 },
    transform: {
      position: { x, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

const stamp = {
  before: "2026-01-01T00:00:00.000Z",
  after: "2026-01-02T00:00:00.000Z",
};

describe("createApplyObjectTransformsCommand", () => {
  it("applies multiple transforms and undoes", () => {
    const base = createEmptyScene({ name: "align" });
    let document = {
      ...base,
      objects: {
        a: mesh("a", 0),
        b: mesh("b", 2),
      },
      rootIds: ["a", "b"],
    };
    const draft = createApplyObjectTransformsCommand(document, [
      {
        objectId: "a",
        before: document.objects.a.transform,
        after: {
          ...document.objects.a.transform,
          position: { x: 1, y: 0, z: 0 },
        },
      },
      {
        objectId: "b",
        before: document.objects.b.transform,
        after: {
          ...document.objects.b.transform,
          position: { x: 1, y: 0, z: 0 },
        },
      },
    ]);
    expect(draft.ok).toBe(true);
    if (!draft.ok) {
      return;
    }
    const applied = applyCommand(
      document,
      { ...draft.data, updatedAt: stamp },
      "do",
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      return;
    }
    document = applied.data;
    expect(document.objects.a?.transform.position.x).toBe(1);
    expect(document.objects.b?.transform.position.x).toBe(1);

    const undone = applyCommand(
      document,
      { ...draft.data, updatedAt: stamp },
      "undo",
    );
    expect(undone.ok).toBe(true);
    if (!undone.ok) {
      return;
    }
    expect(undone.data.objects.a?.transform.position.x).toBe(0);
    expect(undone.data.objects.b?.transform.position.x).toBe(2);
  });
});