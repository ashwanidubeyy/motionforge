import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePlaybackStore } from "../stores/playback-store";
import { useTimelineStore } from "../stores/timeline-store";
import { startPlaybackLoop, stopPlaybackLoop } from "./playback-loop";

describe("playback loop", () => {
  beforeEach(() => {
    stopPlaybackLoop();
    usePlaybackStore.setState({
      mode: "editing",
      activeClipId: null,
      speed: 1,
    });
    useTimelineStore.setState({ playheadSeconds: 0 });
    vi.restoreAllMocks();
  });

  it("does not call zustand setState during requestAnimationFrame ticks", () => {
    usePlaybackStore.setState({ mode: "playing", activeClipId: "clip" });
    const setState = vi.spyOn(usePlaybackStore, "setState");
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.spyOn(globalThis, "cancelAnimationFrame").mockImplementation(() => {});
    startPlaybackLoop();
    const first = rafCallbacks[0];
    const second = rafCallbacks[1];
    expect(first).toBeDefined();
    if (first !== undefined) {
      first(0);
    }
    if (second !== undefined) {
      second(16);
    }
    expect(setState.mock.calls.length).toBe(0);
    stopPlaybackLoop();
  });
});