import type { SceneDocument } from "@motionforge/schema";
import { useSceneDirtyStore } from "../stores/scene-dirty-store";
import { useSelectionStore } from "../stores/selection-store";
import { useSceneStore } from "../stores/scene-store";
import { useHistoryStore } from "../stores/history-store";

export function applyDocumentEdit(document: SceneDocument): void {
  useSceneStore.getState().setDocument(document);
  useSceneDirtyStore.getState().refreshDirtyFlag();
}

export function applyDocumentReplace(document: SceneDocument): void {
  useSelectionStore.getState().clear();
  useSceneStore.getState().replaceDocument(document);
  useSceneDirtyStore.getState().markCleanFromDocument(document);
  useHistoryStore.getState().resetHistory(document);
}