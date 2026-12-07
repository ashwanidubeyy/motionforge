import { create } from "zustand";

export type SelectionStoreState = {
  selectedObjectId: string | null;
  select: (id: string) => void;
  clear: () => void;
};

export const useSelectionStore = create<SelectionStoreState>((set) => ({
  selectedObjectId: null,
  select: (id) => {
    set({ selectedObjectId: id });
  },
  clear: () => {
    set({ selectedObjectId: null });
  },
}));