import { create } from "zustand";

export type TransformGizmoMode = "translate" | "rotate" | "scale";

export type ViewportMode =
  | "edit"
  | "timelinePreview"
  | "interactionPreview";

export type ViewportStoreState = {
  transformMode: TransformGizmoMode;
  viewportMode: ViewportMode;
  setTransformMode: (mode: TransformGizmoMode) => void;
  setViewportMode: (mode: ViewportMode) => void;
};

export const useViewportStore = create<ViewportStoreState>((set) => ({
  transformMode: "translate",
  viewportMode: "edit",
  setTransformMode: (mode) => {
    set({ transformMode: mode });
  },
  setViewportMode: (mode) => {
    set({ viewportMode: mode });
  },
}));

export function isInteractionPreviewActive(): boolean {
  return useViewportStore.getState().viewportMode === "interactionPreview";
}