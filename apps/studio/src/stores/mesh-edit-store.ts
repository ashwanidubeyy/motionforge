import { create } from "zustand";
import type { MeshEditSelectionMode } from "../mesh-edit/mesh-edit-topology";

export type MeshEditStoreState = {
  active: boolean;
  objectId: string | null;
  selectionMode: MeshEditSelectionMode;
  selectedVertexIndices: number[];
  selectedEdgeKeys: string[];
  selectedFaceIndices: number[];
  enter: (objectId: string) => void;
  exit: () => void;
  setSelectionMode: (mode: MeshEditSelectionMode) => void;
  toggleVertex: (index: number, toggle: boolean) => void;
  toggleEdge: (key: string, toggle: boolean) => void;
  toggleFace: (faceIndex: number, toggle: boolean) => void;
  clearVertices: () => void;
};

const initialSelection = {
  selectionMode: "vertex" as const,
  selectedVertexIndices: [] as number[],
  selectedEdgeKeys: [] as string[],
  selectedFaceIndices: [] as number[],
};

function toggleInList<T extends number | string>(
  existing: readonly T[],
  value: T,
  toggle: boolean,
): T[] {
  if (!toggle) {
    return [value];
  }
  const next = new Set(existing);
  if (next.has(value)) {
    next.delete(value);
  } else {
    next.add(value);
  }
  const sorted = [...next];
  sorted.sort((a, b) => {
    if (typeof a === "number" && typeof b === "number") {
      return a - b;
    }
    return String(a).localeCompare(String(b));
  });
  return sorted;
}

export const useMeshEditStore = create<MeshEditStoreState>((set, get) => ({
  active: false,
  objectId: null,
  ...initialSelection,
  enter: (objectId) => {
    set({
      active: true,
      objectId,
      ...initialSelection,
    });
  },
  exit: () => {
    set({
      active: false,
      objectId: null,
      ...initialSelection,
    });
  },
  setSelectionMode: (mode) => {
    if (!get().active) {
      return;
    }
    if (get().selectionMode === mode) {
      return;
    }
    set({
      selectionMode: mode,
      selectedVertexIndices: [],
      selectedEdgeKeys: [],
      selectedFaceIndices: [],
    });
  },
  toggleVertex: (index, toggle) => {
    if (!get().active) {
      return;
    }
    set((state) => ({
      selectedVertexIndices: toggleInList(
        state.selectedVertexIndices,
        index,
        toggle,
      ),
    }));
  },
  toggleEdge: (key, toggle) => {
    if (!get().active) {
      return;
    }
    set((state) => ({
      selectedEdgeKeys: toggleInList(state.selectedEdgeKeys, key, toggle),
    }));
  },
  toggleFace: (faceIndex, toggle) => {
    if (!get().active) {
      return;
    }
    set((state) => ({
      selectedFaceIndices: toggleInList(
        state.selectedFaceIndices,
        faceIndex,
        toggle,
      ),
    }));
  },
  clearVertices: () => {
    set({ selectedVertexIndices: [] });
  },
}));

export function isMeshEditActiveForObject(objectId: string): boolean {
  const state = useMeshEditStore.getState();
  return state.active && state.objectId === objectId;
}