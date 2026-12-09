import { create } from "zustand";

const STORAGE_KEY = "motionforge.studio.uiInstructions";

type UiInstructionsState = {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
  toggle: () => void;
};

function readEnabled(): boolean {
  if (typeof window === "undefined") {
    return true;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return true;
    }
    return raw !== "false";
  } catch {
    return true;
  }
}

function writeEnabled(enabled: boolean): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    return;
  }
}

export const useUiInstructionsStore = create<UiInstructionsState>((set, get) => ({
  enabled: readEnabled(),
  setEnabled: (enabled) => {
    writeEnabled(enabled);
    set({ enabled });
  },
  toggle: () => {
    const next = !get().enabled;
    writeEnabled(next);
    set({ enabled: next });
  },
}));