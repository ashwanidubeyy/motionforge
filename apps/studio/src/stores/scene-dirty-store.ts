import { createDefaultScene, serializeScene } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { create } from "zustand";
import { useSceneStore } from "./scene-store";

function canonicalSerialized(document: SceneDocument): string | null {
  const result = serializeScene(document);
  if (!result.ok) {
    return null;
  }
  return result.data;
}

const initialDocument = createDefaultScene();
const initialBaseline = canonicalSerialized(initialDocument);
if (initialBaseline === null) {
  throw new Error("Default scene failed serialization");
}

export type SceneDirtyStoreState = {
  baselineSerialized: string;
  isDirty: boolean;
  markCleanFromDocument: (document: SceneDocument) => void;
  refreshDirtyFlag: () => void;
};

export const useSceneDirtyStore = create<SceneDirtyStoreState>((set, get) => ({
  baselineSerialized: initialBaseline,
  isDirty: false,
  markCleanFromDocument: (document) => {
    const serialized = canonicalSerialized(document);
    if (serialized === null) {
      return;
    }
    set({ baselineSerialized: serialized, isDirty: false });
  },
  refreshDirtyFlag: () => {
    const current = useSceneStore.getState().document;
    const serialized = canonicalSerialized(current);
    if (serialized === null) {
      set({ isDirty: true });
      return;
    }
    set({ isDirty: serialized !== get().baselineSerialized });
  },
}));