import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useViewportStore } from "../stores/viewport-store";
import { useGizmoModeShortcuts } from "./use-gizmo-mode-shortcuts";

describe("useGizmoModeShortcuts", () => {
  beforeEach(() => {
    useViewportStore.setState({
      transformMode: "translate",
      setTransformMode: useViewportStore.getState().setTransformMode,
    });
  });

  it("sets rotate mode on E and scale mode on R", () => {
    renderHook(() => {
      useGizmoModeShortcuts();
    });
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "e" }));
    expect(useViewportStore.getState().transformMode).toBe("rotate");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "R" }));
    expect(useViewportStore.getState().transformMode).toBe("scale");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "w" }));
    expect(useViewportStore.getState().transformMode).toBe("translate");
  });

  it("ignores W E R shortcuts when focus is in a text input", () => {
    renderHook(() => {
      useGizmoModeShortcuts();
    });
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "e", bubbles: true }));
    expect(useViewportStore.getState().transformMode).toBe("translate");
    input.remove();
  });
});