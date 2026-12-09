import {
  addPrimitiveToScene,
  createDefaultScene,
  serializeScene,
} from "@motionforge/core";
import { beforeEach, describe, expect, it } from "vitest";
import { useSceneStore } from "./scene-store";
import {
  objectSelectionSetChanged,
  selectedObjectIds,
  useSelectionStore,
} from "./selection-store";

describe("useSelectionStore", () => {
  beforeEach(() => {
    useSelectionStore.setState({
      selection: null,
      selections: [],
      select: useSelectionStore.getState().select,
      clear: useSelectionStore.getState().clear,
    });
  });

  it("select sets an object selection", () => {
    useSelectionStore.getState().select({ kind: "object", id: "mesh-a" });
    expect(useSelectionStore.getState().selection).toEqual({
      kind: "object",
      id: "mesh-a",
    });
    expect(useSelectionStore.getState().selections).toEqual([
      { kind: "object", id: "mesh-a" },
    ]);
  });

  it("selects a light and a camera", () => {
    useSelectionStore.getState().select({ kind: "light", id: "sun" });
    expect(useSelectionStore.getState().selection).toEqual({
      kind: "light",
      id: "sun",
    });
    useSelectionStore.getState().select({ kind: "camera", id: "cam" });
    expect(useSelectionStore.getState().selection).toEqual({
      kind: "camera",
      id: "cam",
    });
    expect(useSelectionStore.getState().selections).toEqual([
      { kind: "camera", id: "cam" },
    ]);
  });

  it("clear resets selection to null", () => {
    useSelectionStore.getState().select({ kind: "object", id: "mesh-a" });
    useSelectionStore.getState().clear();
    expect(useSelectionStore.getState().selection).toBeNull();
    expect(useSelectionStore.getState().selections).toEqual([]);
  });

  it("selecting another id replaces the previous selection", () => {
    useSelectionStore.getState().select({ kind: "object", id: "mesh-a" });
    useSelectionStore.getState().select({ kind: "object", id: "mesh-b" });
    expect(useSelectionStore.getState().selection).toEqual({
      kind: "object",
      id: "mesh-b",
    });
    expect(useSelectionStore.getState().selections).toEqual([
      { kind: "object", id: "mesh-b" },
    ]);
  });

  it("toggles object multi-select and a light replaces that set", () => {
    useSelectionStore.getState().select({ kind: "object", id: "mesh-a" });
    useSelectionStore
      .getState()
      .select({ kind: "object", id: "mesh-b" }, { toggle: true });
    expect(useSelectionStore.getState().selections).toEqual([
      { kind: "object", id: "mesh-a" },
      { kind: "object", id: "mesh-b" },
    ]);
    expect(useSelectionStore.getState().selection).toEqual({
      kind: "object",
      id: "mesh-b",
    });
    useSelectionStore.getState().select({ kind: "light", id: "sun" });
    expect(useSelectionStore.getState().selection).toEqual({
      kind: "light",
      id: "sun",
    });
    expect(useSelectionStore.getState().selections).toEqual([
      { kind: "light", id: "sun" },
    ]);
  });

  it("tracks multiple object ids for viewport multi-select", () => {
    useSelectionStore.getState().select({ kind: "object", id: "mesh-a" });
    useSelectionStore
      .getState()
      .select({ kind: "object", id: "mesh-b" }, { toggle: true });
    expect(selectedObjectIds(useSelectionStore.getState().selections)).toEqual([
      "mesh-a",
      "mesh-b",
    ]);
    expect(
      objectSelectionSetChanged(
        useSelectionStore.getState().selections,
        [{ kind: "object", id: "mesh-a" }],
      ),
    ).toBe(true);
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
    const lightId = Object.keys(added.data.lights)[0];
    expect(lightId).toBeDefined();
    if (lightId === undefined) {
      return;
    }
    useSelectionStore.getState().select({ kind: "object", id: objectId });
    useSelectionStore.getState().select({ kind: "light", id: lightId });
    const withSelection = serializeScene(useSceneStore.getState().document);
    expect(withSelection).toEqual(withoutSelection);
  });
});
