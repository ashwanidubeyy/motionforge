import { create } from "zustand";

export type TimelineStoreState = {
  playheadSeconds: number;
  setPlayheadSeconds: (seconds: number) => void;
};

export const useTimelineStore = create<TimelineStoreState>((set) => ({
  playheadSeconds: 0,
  setPlayheadSeconds: (seconds) => {
    set({ playheadSeconds: seconds });
  },
}));