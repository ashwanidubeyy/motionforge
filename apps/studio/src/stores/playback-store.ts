import { create } from "zustand";

export type PlaybackMode = "editing" | "playing" | "paused";

export type PlaybackStoreState = {
  mode: PlaybackMode;
  activeClipId: string | null;
  speed: number;
  setMode: (mode: PlaybackMode) => void;
  setActiveClipId: (clipId: string | null) => void;
  setSpeed: (speed: number) => void;
};

export const usePlaybackStore = create<PlaybackStoreState>((set) => ({
  mode: "editing",
  activeClipId: null,
  speed: 1,
  setMode: (mode) => {
    set({ mode });
  },
  setActiveClipId: (clipId) => {
    set({ activeClipId: clipId });
  },
  setSpeed: (speed) => {
    set({ speed });
  },
}));

export function isTransformEditingLocked(): boolean {
  return usePlaybackStore.getState().mode !== "editing";
}