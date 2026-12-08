import { addPrimitiveToScene, createDefaultScene } from "@motionforge/core";
import { DEFAULT_MATERIAL_ID } from "@motionforge/schema";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { UI } from "../../constants/ui";
import { useHistoryStore } from "../../stores/history-store";
import { useSceneStore } from "../../stores/scene-store";
import { useSelectionStore } from "../../stores/selection-store";
import { InspectorPanel } from "../InspectorPanel";

function setup(document = createDefaultScene()) {
  useSceneStore.setState({
    document,
    editorCameraEpoch: 0,
    setDocument: useSceneStore.getState().setDocument,
    replaceDocument: useSceneStore.getState().replaceDocument,
  });
  useHistoryStore.getState().resetHistory(document);
}

beforeEach(() => {
  useSelectionStore.setState({
    selection: null,
    selections: [],
    select: useSelectionStore.getState().select,
    clear: useSelectionStore.getState().clear,
  });
  setup();
});

describe("InspectorHexField via InspectorPanel", () => {
  it("commits material color from the native color input change event", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const objectId = added.data.rootIds[0];
    expect(objectId).toBeDefined();
    if (objectId === undefined) {
      return;
    }
    setup(added.data);
    useSelectionStore.getState().select({ kind: "object", id: objectId });
    render(<InspectorPanel />);
    const pickers = document.querySelectorAll('input[type="color"]');
    expect(pickers.length).toBeGreaterThan(0);
    const colorInput = pickers[0];
    expect(colorInput).toBeInstanceOf(HTMLInputElement);
    if (!(colorInput instanceof HTMLInputElement)) {
      return;
    }
    fireEvent.input(colorInput, { target: { value: "#112233" } });
    fireEvent.change(colorInput, { target: { value: "#112233" } });
    expect(
      useSceneStore.getState().document.materials[DEFAULT_MATERIAL_ID]?.color,
    ).toBe("#112233");
    expect(useHistoryStore.getState().canUndo()).toBe(true);
  });

  it("commits scene background from the color input", () => {
    render(<InspectorPanel />);
    const pickers = document.querySelectorAll('input[type="color"]');
    const backgroundPicker = [...pickers].find((node) => {
      return (
        node instanceof HTMLInputElement &&
        node.getAttribute("aria-label") === UI.inspector.scene.background
      );
    });
    expect(backgroundPicker).toBeDefined();
    if (!(backgroundPicker instanceof HTMLInputElement)) {
      return;
    }
    fireEvent.input(backgroundPicker, { target: { value: "#445566" } });
    fireEvent.change(backgroundPicker, { target: { value: "#445566" } });
    expect(useSceneStore.getState().document.settings.backgroundColor).toBe(
      "#445566",
    );
  });
});