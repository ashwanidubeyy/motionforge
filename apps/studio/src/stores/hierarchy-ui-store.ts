import { create } from "zustand";

export type HierarchyUiStoreState = {
  pendingReparentSourceId: string | null;
  beginReparent: (objectId: string) => void;
  cancelReparent: () => void;
};

export const useHierarchyUiStore = create<HierarchyUiStoreState>((set) => ({
  pendingReparentSourceId: null,
  beginReparent: (objectId) => {
    set({ pendingReparentSourceId: objectId });
  },
  cancelReparent: () => {
    set({ pendingReparentSourceId: null });
  },
}));
