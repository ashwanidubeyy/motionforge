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
  viewportMode: ViewportMode;
  setTransformMode: (mode: TransformGizmoMode) => void;
  setTransformSpace: (space: TransformGizmoSpace) => void;
  setViewportMode: (mode: ViewportMode) => void;
};

export const useViewportStore = create<ViewportStoreState>((set) => ({
  transformMode: "translate",
  transformSpace: "world",
  viewportMode: "edit",
  setTransformMode: (mode) => {
    set({ transformMode: mode });
  },
  setTransformSpace: (space) => {
    set({ transformSpace: space });
  },
  setViewportMode: (mode) => {
    set({ viewportMode: mode });
  },
}));

export function isInteractionPreviewActive(): boolean {
  return useViewportStore.getState().viewportMode === "interactionPreview";
}