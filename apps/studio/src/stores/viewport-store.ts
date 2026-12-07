import { create } from "zustand";

export type TransformGizmoMode = "translate" | "rotate" | "scale";

export type ViewportStoreState = {
  transformMode: TransformGizmoMode;
  setTransformMode: (mode: TransformGizmoMode) => void;
};

export const useViewportStore = create<ViewportStoreState>((set) => ({
  transformMode: "translate",
  setTransformMode: (mode) => {
    set({ transformMode: mode });
  },
}));