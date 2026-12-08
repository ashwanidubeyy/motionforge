import { create } from "zustand";

export type SelectObjectOptions = {
  toggle?: boolean;
};

export type SelectionStoreState = {
  selectedObjectId: string | null;
  selectedObjectIds: string[];
  select: (id: string, options?: SelectObjectOptions) => void;
  clear: () => void;
};

export const useSelectionStore = create<SelectionStoreState>((set) => ({
  selectedObjectId: null,
  selectedObjectIds: [],
  select: (id, options) => {
    if (options?.toggle === true) {
      set((state) => {
        const base =
          state.selectedObjectIds.length > 0
            ? state.selectedObjectIds
            : state.selectedObjectId !== null
              ? [state.selectedObjectId]
              : [];
        const next = new Set(base);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        const selectedObjectIds = [...next];
        const selectedObjectId = next.has(id)
          ? id
          : (selectedObjectIds[0] ?? null);
        return { selectedObjectId, selectedObjectIds };
      });
      return;
    }
    set({ selectedObjectId: id, selectedObjectIds: [id] });
  },
  clear: () => {
    set({ selectedObjectId: null, selectedObjectIds: [] });
  },
}));