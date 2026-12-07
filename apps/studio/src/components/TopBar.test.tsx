import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { createDefaultScene } from "@motionforge/core";
import { UI } from "../constants/ui";
import { useSceneDirtyStore } from "../stores/scene-dirty-store";
import { useSceneStore } from "../stores/scene-store";
import { TopBar } from "./TopBar";

const hostileName = '<img src=x onerror=alert(1)>';

beforeEach(() => {
  const document = createDefaultScene();
  document.metadata.name = hostileName;
  useSceneStore.setState({
    document,
    editorCameraEpoch: 0,
    setDocument: useSceneStore.getState().setDocument,
    replaceDocument: useSceneStore.getState().replaceDocument,
  });
  useSceneDirtyStore.getState().markCleanFromDocument(document);
});

describe("TopBar", () => {
  it("renders metadata.name as plain text without HTML injection", () => {
    render(<TopBar />);
    expect(screen.getByLabelText(UI.topBar.projectNameLabel)).toHaveTextContent(
      hostileName,
    );
    expect(document.querySelector("img")).toBeNull();
  });

  it("shows unsaved indicator when dirty", () => {
    useSceneDirtyStore.setState({ isDirty: true });
    render(<TopBar />);
    expect(
      screen.getByLabelText(UI.topBar.unsavedChanges),
    ).toBeInTheDocument();
  });
});