import { create } from "zustand";

export type TransformGizmoMode = "translate" | "rotate" | "scale";

export type TransformGizmoSpace = "world" | "local";

export type ViewportMode =
  | "edit"
  | "timelinePreview"
  | "interactionPreview";

export type ViewportStoreState = {
  transformMode: TransformGizmoMode;
  transformSpace: TransformGizmoSpace;
  snapToGrid: boolean;
  snapToObjects: boolean;
  viewportMode: ViewportMode;
  setTransformMode: (mode: TransformGizmoMode) => void;
  setTransformSpace: (space: TransformGizmoSpace) => void;
  setSnapToGrid: (enabled: boolean) => void;
  toggleSnapToGrid: () => void;
  setSnapToObjects: (enabled: boolean) => void;
  toggleSnapToObjects: () => void;
  setViewportMode: (mode: ViewportMode) => void;
};

export const useViewportStore = create<ViewportStoreState>((set) => ({
  transformMode: "translate",
  transformSpace: "world",
  snapToGrid: false,
  snapToObjects: false,
  viewportMode: "edit",
  setTransformMode: (mode) => {
    set({ transformMode: mode });
  },
  setTransformSpace: (space) => {
    set({ transformSpace: space });
  },
  setSnapToGrid: (enabled) => {
    set({ snapToGrid: enabled });
  },
  toggleSnapToGrid: () => {
    set((state) => ({ snapToGrid: !state.snapToGrid }));
  },
  setSnapToObjects: (enabled) => {
    set({ snapToObjects: enabled });
  },
  toggleSnapToObjects: () => {
    set((state) => ({ snapToObjects: !state.snapToObjects }));
  },
  setViewportMode: (mode) => {
    set({ viewportMode: mode });
  },
}));

export function isInteractionPreviewActive(): boolean {
  return useViewportStore.getState().viewportMode === "interactionPreview";
}