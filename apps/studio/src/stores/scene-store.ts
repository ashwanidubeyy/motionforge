import { createDefaultScene } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { create } from "zustand";

export type SceneStoreState = {
  document: SceneDocument;
  setDocument: (document: SceneDocument) => void;
};

export const useSceneStore = create<SceneStoreState>((set) => ({
  document: createDefaultScene(),
  setDocument: (document) => {
    set({ document });
  },
}));