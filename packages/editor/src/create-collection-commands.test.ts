import {
  createEmptyScene,
  DEFAULT_MATERIAL_ID,
  type MeshObject,
  type SceneDocument,
} from "@motionforge/schema";
import { describe, expect, it } from "vitest";
import { applyCommand } from "./apply-command.js";
import {
  createAddCollectionCommand,
  createDeleteCollectionCommand,
  createSetObjectCollectionCommand,
} from "./create-collection-commands.js";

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

describe("collection commands", () => {
  it("adds, assigns, and deletes a collection with undo data", () => {
    const base = createEmptyScene({ name: "collections" });
    const baseDocument: SceneDocument = {
      ...base,
      objects: { mesh1: mesh("mesh1") },
      rootIds: ["mesh1"],
    };
    const addDraft = createAddCollectionCommand(baseDocument, {
      id: "col1",
      name: "Props",
    });
    expect(addDraft.ok).toBe(true);
    if (!addDraft.ok) {
      return;
    }
    let document = structuredClone(baseDocument);
    let applied = applyCommand(
      document,
      { ...addDraft.data, updatedAt: stamp },
      "do",
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      return;
    }
    document = applied.data;
    const assignDraft = createSetObjectCollectionCommand(
      document,
      "mesh1",
      "col1",
    );
    expect(assignDraft.ok).toBe(true);
    if (!assignDraft.ok) {
      return;
    }
    applied = applyCommand(
      document,
      { ...assignDraft.data, updatedAt: stamp },
      "do",
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      return;
    }
    document = applied.data;
    expect(document.objects.mesh1?.collectionId).toBe("col1");
    const deleteDraft = createDeleteCollectionCommand(document, "col1");
    expect(deleteDraft.ok).toBe(true);
    if (!deleteDraft.ok) {
      return;
    }
    applied = applyCommand(
      document,
      { ...deleteDraft.data, updatedAt: stamp },
      "do",
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      return;
    }
    expect(applied.data.collections.col1).toBeUndefined();
    expect(applied.data.objects.mesh1?.collectionId).toBeUndefined();
  });
});