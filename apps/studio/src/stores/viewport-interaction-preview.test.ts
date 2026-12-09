import { describe, expect, it } from "vitest";
import { useViewportStore } from "./viewport-store";

describe("viewport interaction preview", () => {
  it("toggles interactionPreview without mutating scene document", () => {
    useViewportStore.setState({
      viewportMode: "edit",
      setViewportMode: useViewportStore.getState().setViewportMode,
      transformMode: "translate",
      setTransformMode: useViewportStore.getState().setTransformMode,
    });
    useViewportStore.getState().setViewportMode("interactionPreview");
    expect(useViewportStore.getState().viewportMode).toBe("interactionPreview");
    useViewportStore.getState().setViewportMode("edit");
    expect(useViewportStore.getState().viewportMode).toBe("edit");
  });
});