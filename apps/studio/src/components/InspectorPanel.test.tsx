import { addPrimitiveToScene, createDefaultScene } from "@motionforge/core";
import userEvent from "@testing-library/user-event";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { UI } from "../constants/ui";
import { radiansToDisplayDegrees } from "../inspector/angle-units";
import { useHistoryStore } from "../stores/history-store";
import { useSceneStore } from "../stores/scene-store";
import { useSelectionStore } from "../stores/selection-store";
import { undoSceneEdit } from "../actions/scene-command-executor";
import { InspectorPanel } from "./InspectorPanel";

function setup(document = createDefaultScene()) {
  useSceneStore.setState({
    document,
    editorCameraEpoch: 0,
    setDocument: useSceneStore.getState().setDocument,
    replaceDocument: useSceneStore.getState().replaceDocument,
  });
  useHistoryStore.getState().resetHistory(document);
  return document;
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

describe("InspectorPanel", () => {
  it("shows empty guidance when nothing is selected", () => {
    render(<InspectorPanel />);
    expect(screen.getByText(UI.inspector.emptySelection)).toBeInTheDocument();
  });

  it("edits position on blur and undo restores it", async () => {
    const user = userEvent.setup();
    const added = addPrimitiveToScene(createDefaultScene(), "sphere");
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
    const inputs = screen.getAllByRole("textbox");
    const xInput = inputs[0];
    expect(xInput).toBeDefined();
    if (xInput === undefined) {
      return;
    }
    await user.clear(xInput);
    await user.type(xInput, "2");
    await user.tab();
    expect(
      useSceneStore.getState().document.objects[objectId]?.transform.position.x,
    ).toBe(2);
    const undone = undoSceneEdit();
    expect(undone.ok).toBe(true);
    expect(
      useSceneStore.getState().document.objects[objectId]?.transform.position.x,
    ).toBe(0);
  });

  it("shows rotation in degrees and does not commit a no-op blur", async () => {
    const user = userEvent.setup();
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
    const object = added.data.objects[objectId];
    expect(object).toBeDefined();
    if (object === undefined) {
      return;
    }
    const withRotation = {
      ...added.data,
      objects: {
        ...added.data.objects,
        [objectId]: {
          ...object,
          transform: {
            ...object.transform,
            rotation: { x: Math.PI / 2, y: 0, z: 0 },
          },
        },
      },
    };
    setup(withRotation);
    useSelectionStore.getState().select({ kind: "object", id: objectId });
    render(<InspectorPanel />);
    const rotationX = screen.getByDisplayValue(
      radiansToDisplayDegrees(Math.PI / 2),
    );
    await user.click(rotationX);
    await user.tab();
    expect(useHistoryStore.getState().canUndo()).toBe(false);
  });

  it("always shows the scene background section", () => {
    render(<InspectorPanel />);
    expect(screen.getByText(UI.inspector.sceneSection)).toBeInTheDocument();
    expect(screen.getByText(UI.inspector.scene.background)).toBeInTheDocument();
  });

  it("shows material fields for a selected mesh", () => {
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
    expect(
      screen.getByRole("heading", { name: UI.inspector.materialSection }),
    ).toBeInTheDocument();
    expect(screen.getByText(UI.inspector.sharedMaterialHint)).toBeInTheDocument();
  });

  it("shows light controls when a light is selected", () => {
    const document = createDefaultScene();
    const lightId = Object.keys(document.lights)[0];
    expect(lightId).toBeDefined();
    if (lightId === undefined) {
      return;
    }
    setup(document);
    useSelectionStore.getState().select({ kind: "light", id: lightId });
    render(<InspectorPanel />);
    expect(screen.getByText(UI.inspector.lightSection)).toBeInTheDocument();
    expect(screen.getByText(UI.inspector.light.intensity)).toBeInTheDocument();
  });

  it("lists geometry fields for a mesh", () => {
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
    expect(screen.getByText(UI.inspector.geometry.width)).toBeInTheDocument();
    expect(screen.getByText(UI.inspector.geometry.depth)).toBeInTheDocument();
  });
});