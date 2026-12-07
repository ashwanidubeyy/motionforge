import {
  addPrimitiveToScene,
  createDefaultScene,
  serializeScene,
} from "@motionforge/core";
import { beforeEach, describe, expect, it } from "vitest";
import { applyDocumentEdit } from "../actions/scene-document-write";
import { useSceneStore } from "./scene-store";
import { useSceneDirtyStore } from "./scene-dirty-store";

beforeEach(() => {
  const doc = createDefaultScene();
  useSceneStore.setState({
    document: doc,
    editorCameraEpoch: 0,
    setDocument: useSceneStore.getState().setDocument,
    replaceDocument: useSceneStore.getState().replaceDocument,
  });
  useSceneDirtyStore.getState().markCleanFromDocument(doc);
});

describe("useSceneDirtyStore", () => {
  it("is clean after marking clean from document", () => {
    expect(useSceneDirtyStore.getState().isDirty).toBe(false);
  });

  it("becomes dirty after an edit and clean again after markClean", () => {
    const added = addPrimitiveToScene(useSceneStore.getState().document, "cube");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    applyDocumentEdit(added.data);
    expect(useSceneDirtyStore.getState().isDirty).toBe(true);
    useSceneDirtyStore.getState().markCleanFromDocument(added.data);
    expect(useSceneDirtyStore.getState().isDirty).toBe(false);
  });

  it("matches canonical serialized text for dirty detection", () => {
    const doc = useSceneStore.getState().document;
    const serialized = serializeScene(doc);
    expect(serialized.ok).toBe(true);
    if (!serialized.ok) {
      return;
    }
    expect(useSceneDirtyStore.getState().baselineSerialized).toBe(serialized.data);
  });
});