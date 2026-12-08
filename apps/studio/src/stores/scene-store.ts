import { createDefaultScene } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { create } from "zustand";

export type SceneStoreState = {
  document: SceneDocument;
  editorCameraEpoch: number;
  setDocument: (document: SceneDocument) => void;
  replaceDocument: (document: SceneDocument) => void;
  resyncEditorCameraFromDocument: () => void;
};

export const useSceneStore = create<SceneStoreState>((set) => ({
  document: createDefaultScene(),
  editorCameraEpoch: 0,
  setDocument: (document) => {
    set({ document });
  },
  replaceDocument: (document) => {
    set((state) => ({
      document,
      editorCameraEpoch: state.editorCameraEpoch + 1,
    }));
  },
  resyncEditorCameraFromDocument: () => {
    set((state) => ({
      editorCameraEpoch: state.editorCameraEpoch + 1,
    }));
  },
}));