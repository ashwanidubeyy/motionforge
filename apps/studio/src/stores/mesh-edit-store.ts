import { create } from "zustand";

export type MeshEditStoreState = {
  active: boolean;
  objectId: string | null;
  selectedVertexIndices: number[];
  enter: (objectId: string) => void;
  exit: () => void;
  toggleVertex: (index: number, toggle: boolean) => void;
  clearVertices: () => void;
};

export const useMeshEditStore = create<MeshEditStoreState>((set, get) => ({
  active: false,
  objectId: null,
  selectedVertexIndices: [],
  enter: (objectId) => {
    set({
      active: true,
      objectId,
      selectedVertexIndices: [],
    });
  },
  exit: () => {
    set({
      active: false,
      objectId: null,
      selectedVertexIndices: [],
    });
  },
  toggleVertex: (index, toggle) => {
    if (!get().active) {
      return;
    }
    set((state) => {
      const existing = state.selectedVertexIndices;
      if (!toggle) {
        return { selectedVertexIndices: [index] };
      }
      const next = new Set(existing);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return { selectedVertexIndices: [...next].sort((a, b) => a - b) };
    });
  },
  clearVertices: () => {
    set({ selectedVertexIndices: [] });
  },
}));

export function isMeshEditActiveForObject(objectId: string): boolean {
  const state = useMeshEditStore.getState();
  return state.active && state.objectId === objectId;
}