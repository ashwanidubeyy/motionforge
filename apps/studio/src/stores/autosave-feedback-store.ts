import { create } from "zustand";

export type AutosaveFeedbackState = {
  warning: string | null;
  showWarning: (message: string) => void;
  dismissWarning: () => void;
};

export const useAutosaveFeedbackStore = create<AutosaveFeedbackState>((set) => ({
  warning: null,
  showWarning: (message) => {
    set({ warning: message });
  },
  dismissWarning: () => {
    set({ warning: null });
  },
}));