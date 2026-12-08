import type { SceneDocument } from "@motionforge/schema";
import { activeCameraSnapshot } from "../viewport/active-camera-snapshot";
import { useSceneDirtyStore } from "../stores/scene-dirty-store";
import { pruneSelectionToDocument } from "../selection/selection-document-sync";
import { useSelectionStore } from "../stores/selection-store";
import { useSceneStore } from "../stores/scene-store";
import { useHistoryStore } from "../stores/history-store";
import { persistSceneAutosaveFromBrowser } from "../persistence/scene-autosave";

export function applyDocumentEdit(document: SceneDocument): void {
  const store = useSceneStore.getState();
  const resyncCamera =
    activeCameraSnapshot(document) !== activeCameraSnapshot(store.document);
  useSceneStore.setState((state) => ({
    document,
    editorCameraEpoch: resyncCamera
      ? state.editorCameraEpoch + 1
      : state.editorCameraEpoch,
  }));
  pruneSelectionToDocument(document);
  useSceneDirtyStore.getState().refreshDirtyFlag();
}

export function applyDocumentReplace(document: SceneDocument): void {
  useSelectionStore.getState().clear();
  useSceneStore.getState().replaceDocument(document);
  useSceneDirtyStore.getState().markCleanFromDocument(document);
  useHistoryStore.getState().resetHistory(document);
  persistSceneAutosaveFromBrowser(document);
}