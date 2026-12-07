import { create } from "zustand";

export type ViewportFeedbackState = {
  message: string | null;
  showMessage: (message: string) => void;
  clearMessage: () => void;
};

export const useViewportFeedbackStore = create<ViewportFeedbackState>((set) => ({
  message: null,
  showMessage: (message) => {
    set({ message });
  },
  clearMessage: () => {
    set({ message: null });
  },
}));