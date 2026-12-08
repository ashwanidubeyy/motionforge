import {
  addObjectToScene,
  addPrimitiveToScene,
  createDefaultScene,
  createPrimitiveObject,
  serializeScene,
} from "@motionforge/core";
import {
  createEditorHistory,
  createSetTransformCommand,
  execute,
} from "@motionforge/editor";
import { commitTransform } from "./commit-transform";
import { beforeEach, describe, expect, it } from "vitest";
import { createPrimitiveInDocument } from "./create-primitive";
import { parseSceneFileText } from "./parse-scene-file-text";
import {
  applyDocumentEdit,
  applyDocumentReplace,
} from "./scene-document-write";
import { useSceneDirtyStore } from "../stores/scene-dirty-store";
import { useHistoryStore } from "../stores/history-store";
import { useSceneStore } from "../stores/scene-store";
import { useSelectionStore } from "../stores/selection-store";

beforeEach(() => {
  const defaultDoc = createDefaultScene();
  useSceneStore.setState({
    document: defaultDoc,
    editorCameraEpoch: 0,
    setDocument: useSceneStore.getState().setDocument,
    replaceDocument: useSceneStore.getState().replaceDocument,
  });
  useHistoryStore.getState().resetHistory(defaultDoc);
  useSelectionStore.setState({
    selectedObjectId: null,
    selectedObjectIds: [],
    select: useSelectionStore.getState().select,
    clear: useSelectionStore.getState().clear,
  });
  useSceneDirtyStore.getState().markCleanFromDocument(defaultDoc);
});

describe("applyDocumentReplace", () => {
  it("clears selection when loading a new document", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "sphere");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const id = added.data.rootIds[0];
    expect(id).toBeDefined();
    if (id === undefined) {
      return;
    }
    useSelectionStore.getState().select(id);
    applyDocumentReplace(createDefaultScene());
    expect(useSelectionStore.getState().selectedObjectId).toBeNull();
  });

  it("does not change the document when parse fails", () => {
    const added = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    applyDocumentEdit(added.data);
    const before = useSceneStore.getState().document;
    const parsed = parseSceneFileText({
      text: "{",
      byteLength: 1,
      mimeType: "application/json",
      fileName: "bad.json",
    });
    expect(parsed.ok).toBe(false);
    if (parsed.ok) {
      return;
    }
    expect(useSceneStore.getState().document).toBe(before);
  });
});

describe("studio scene round trip", () => {
  it("serialize(load(serialize(doc))) equals serialize(doc) after create and transform", () => {
    const first = createPrimitiveInDocument(createDefaultScene(), "sphere");
    expect(first.ok).toBe(true);
    if (!first.ok) {
      return;
    }
    let document = first.data;
    const child = createPrimitiveObject("cube", {
      name: "Child",
      parentId: document.rootIds[0] ?? null,
    });
    const withChild = addObjectToScene(document, child);
    expect(withChild.ok).toBe(true);
    if (!withChild.ok) {
      return;
    }
    document = withChild.data;
    const childId = child.id;
    const moved = commitTransform(document, childId, {
      position: { x: 0.5, y: 1, z: -0.25 },
      rotation: { x: 0, y: 0.25, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    });
    expect(moved.kind).toBe("ok");
    if (moved.kind !== "ok") {
      return;
    }
    const draft = createSetTransformCommand(
      document,
      moved.objectId,
      moved.transform,
    );
    expect(draft.ok).toBe(true);
    if (!draft.ok) {
      return;
    }
    const applied = execute(createEditorHistory(document), draft.data);
    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      return;
    }
    document = {
      ...applied.data.document,
      metadata: {
        ...applied.data.document.metadata,
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    };
    const firstSerialize = serializeScene(document);
    expect(firstSerialize.ok).toBe(true);
    if (!firstSerialize.ok) {
      return;
    }
    const loaded = parseSceneFileText({
      text: firstSerialize.data,
      byteLength: firstSerialize.data.length,
      mimeType: "application/json",
      fileName: "roundtrip.json",
    });
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) {
      return;
    }
    const secondSerialize = serializeScene(loaded.document);
    expect(secondSerialize.ok).toBe(true);
    if (!secondSerialize.ok) {
      return;
    }
    expect(secondSerialize.data).toBe(firstSerialize.data);
  });
});