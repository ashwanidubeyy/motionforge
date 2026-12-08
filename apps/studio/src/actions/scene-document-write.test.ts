import { createDefaultScene } from "@motionforge/core";
import { describe, expect, it, beforeEach } from "vitest";
import { useHistoryStore } from "../stores/history-store";
import { useSceneStore } from "../stores/scene-store";
import { commitInspectorCamera } from "./inspector-edits";
import { applyDocumentEdit } from "./scene-document-write";
import { undoSceneEdit } from "./scene-command-executor";

function resetStores(document: ReturnType<typeof createDefaultScene>) {
  useSceneStore.setState({
    document,
    editorCameraEpoch: 0,
    setDocument: useSceneStore.getState().setDocument,
    replaceDocument: useSceneStore.getState().replaceDocument,
    resyncEditorCameraFromDocument:
      useSceneStore.getState().resyncEditorCameraFromDocument,
  });
  useHistoryStore.getState().resetHistory(document);
}

beforeEach(() => {
  resetStores(createDefaultScene());
});

describe("applyDocumentEdit", () => {
  it("resyncs the editor camera on undo of an active camera edit", () => {
    const document = createDefaultScene();
    const camera = document.cameras[document.activeCameraId];
    expect(camera).toBeDefined();
    if (camera === undefined) {
      return;
    }
    resetStores(document);
    const epochStart = useSceneStore.getState().editorCameraEpoch;
    const applied = commitInspectorCamera({ ...camera, fov: camera.fov + 20 });
    expect(applied.ok).toBe(true);
    expect(useSceneStore.getState().editorCameraEpoch).toBe(epochStart + 1);
    const undone = undoSceneEdit();
    expect(undone.ok).toBe(true);
    expect(
      useSceneStore.getState().document.cameras[document.activeCameraId]?.fov,
    ).toBe(camera.fov);
    expect(useSceneStore.getState().editorCameraEpoch).toBe(epochStart + 2);
  });

  it("does not resync the editor camera when unrelated fields change", () => {
    const document = createDefaultScene();
    resetStores(document);
    const epochStart = useSceneStore.getState().editorCameraEpoch;
    const next = {
      ...document,
      metadata: { ...document.metadata, name: "Renamed only" },
    };
    applyDocumentEdit(next);
    expect(useSceneStore.getState().editorCameraEpoch).toBe(epochStart);
  });
});