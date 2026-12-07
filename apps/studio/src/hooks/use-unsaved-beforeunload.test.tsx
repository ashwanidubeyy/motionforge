import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createDefaultScene } from "@motionforge/core";
import { useSceneDirtyStore } from "../stores/scene-dirty-store";
import { useUnsavedBeforeUnload } from "./use-unsaved-beforeunload";

describe("useUnsavedBeforeUnload", () => {
  beforeEach(() => {
    useSceneDirtyStore.setState({
      baselineSerialized: "",
      isDirty: false,
      markCleanFromDocument: useSceneDirtyStore.getState().markCleanFromDocument,
      refreshDirtyFlag: useSceneDirtyStore.getState().refreshDirtyFlag,
    });
    useSceneDirtyStore.getState().markCleanFromDocument(createDefaultScene());
  });

  it("registers beforeunload only when dirty", () => {
    const addSpy = vi.spyOn(window, "addEventListener");
    const removeSpy = vi.spyOn(window, "removeEventListener");
    useSceneDirtyStore.setState({ isDirty: true });
    const { unmount } = renderHook(() => {
      useUnsavedBeforeUnload();
    });
    expect(addSpy.mock.calls.some((call) => call[0] === "beforeunload")).toBe(
      true,
    );
    unmount();
    expect(
      removeSpy.mock.calls.some((call) => call[0] === "beforeunload"),
    ).toBe(true);
  });
});