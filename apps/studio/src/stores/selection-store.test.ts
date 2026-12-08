import {
  addPrimitiveToScene,
  createDefaultScene,
  serializeScene,
} from "@motionforge/core";
import { beforeEach, describe, expect, it } from "vitest";
import { useSceneStore } from "./scene-store";
import { useSelectionStore } from "./selection-store";

describe("useSelectionStore", () => {
  beforeEach(() => {
    useSelectionStore.setState({
      selectedObjectId: null,
      selectedObjectIds: [],
      select: useSelectionStore.getState().select,
      clear: useSelectionStore.getState().clear,
    });
  });

  it("select sets selectedObjectId", () => {
    useSelectionStore.getState().select("mesh-a");
    expect(useSelectionStore.getState().selectedObjectId).toBe("mesh-a");
  });

  it("clear resets selectedObjectId to null", () => {
    useSelectionStore.getState().select("mesh-a");
    useSelectionStore.getState().clear();
    expect(useSelectionStore.getState().selectedObjectId).toBeNull();
  });

  it("selecting another id replaces the previous selection", () => {
    useSelectionStore.getState().select("mesh-a");
    useSelectionStore.getState().select("mesh-b");
    expect(useSelectionStore.getState().selectedObjectId).toBe("mesh-b");
  });

  it("does not change serialized scene output when a selection is active", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "sphere");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    useSceneStore.getState().setDocument(added.data);
    const withoutSelection = serializeScene(added.data);
    const objectId = added.data.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    useSelectionStore.getState().select(objectId);
    const withSelection = serializeScene(useSceneStore.getState().document);
    expect(withSelection).toEqual(withoutSelection);
  });
});