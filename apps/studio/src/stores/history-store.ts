import {
  createEditorHistory,
  execute,
  redo,
  undo,
  type CommandDraft,
  type EditorHistory,
} from "@motionforge/editor";
import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { create } from "zustand";
import { useSceneStore } from "./scene-store";

export type HistoryStoreState = {
  history: EditorHistory;
  resetHistory: (document: SceneDocument) => void;
  runCommand: (draft: CommandDraft) => CoreResult<SceneDocument>;
  undoEdit: () => CoreResult<SceneDocument>;
  redoEdit: () => CoreResult<SceneDocument>;
  canUndo: () => boolean;
  canRedo: () => boolean;
};

export const useHistoryStore = create<HistoryStoreState>((set, get) => ({
  history: createEditorHistory(useSceneStore.getState().document),

  resetHistory: (document) => {
    set({ history: createEditorHistory(document) });
  },

  runCommand: (draft) => {
    const applied = execute(get().history, draft);
    if (!applied.ok) {
      return coreErr(applied.errors);
    }
    set({ history: applied.data });
    return coreOk(applied.data.document);
  },

  undoEdit: () => {
    const applied = undo(get().history);
    if (!applied.ok) {
      return coreErr(applied.errors);
    }
    set({ history: applied.data });
    return coreOk(applied.data.document);
  },

  redoEdit: () => {
    const applied = redo(get().history);
    if (!applied.ok) {
      return coreErr(applied.errors);
    }
    set({ history: applied.data });
    return coreOk(applied.data.document);
  },

  canUndo: () => get().history.undo.length > 0,

  canRedo: () => get().history.redo.length > 0,
}));
