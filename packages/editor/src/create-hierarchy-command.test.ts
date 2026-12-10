import { createEmptyScene, DEFAULT_MATERIAL_ID } from "@motionforge/schema";
import { describe, expect, it } from "vitest";
import { applyCommand } from "./apply-command.js";
import {
  createDuplicateObjectsCommand,
  createUngroupObjectsCommand,
} from "./create-hierarchy-command.js";
import type { GroupObject, MeshObject, SceneDocument } from "@motionforge/schema";

function mesh(id: string, name: string, parentId: string | null): MeshObject {
  return {
    id,
    name,
    parentId,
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

describe("createDuplicateObjectsCommand", () => {
  it("adds cloned subtrees and restores on undo", () => {
    const base = createEmptyScene({ name: "dup" });
    let document: SceneDocument = {
      ...base,
      objects: {
        a: mesh("a", "A", null),
        b: mesh("b", "B", "a"),
      },
      rootIds: ["a"],
    };
    const duplicateA = mesh("a2", "A copy", null);
    const duplicateB = mesh("b2", "B", "a2");
    duplicateA.transform.position.x = 1;
    const draft = createDuplicateObjectsCommand(document, [
      duplicateA,
      duplicateB,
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
    expect(document.objects.a2).toBeDefined();
    expect(document.objects.b2?.parentId).toBe("a2");
    expect(document.rootIds).toContain("a2");

    const undone = applyCommand(
      document,
      { ...draft.data, updatedAt: stamp },
      "undo",
    );
    expect(undone.ok).toBe(true);
    if (!undone.ok) {
      return;
    }
    expect(undone.data.objects.a2).toBeUndefined();
    expect(undone.data.rootIds).toEqual(["a"]);
  });
});

describe("createUngroupObjectsCommand", () => {
  it("moves children to the group parent and removes the group", () => {
    const base = createEmptyScene({ name: "ungroup" });
    const group: GroupObject = {
      id: "grp",
      name: "Group",
      type: "group",
      parentId: null,
      visible: true,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    let document: SceneDocument = {
      ...base,
      objects: {
        grp: group,
        c1: mesh("c1", "C1", "grp"),
        c2: mesh("c2", "C2", "grp"),
      },
      rootIds: ["grp"],
    };
    const draft = createUngroupObjectsCommand(document, "grp");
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
    expect(document.objects.grp).toBeUndefined();
    expect(document.objects.c1?.parentId).toBe(null);
    expect(document.rootIds).toEqual(expect.arrayContaining(["c1", "c2"]));
  });
});