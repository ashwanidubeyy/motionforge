import { renderHook } from "@testing-library/react";
import { describe, expect, it, beforeEach } from "vitest";
import { useSelectionStore } from "../stores/selection-store";
import { useSelectionEscape } from "./use-selection-escape";

describe("useSelectionEscape", () => {
  beforeEach(() => {
    useSelectionStore.setState({
      selection: { kind: "object", id: "mesh-a" },
      selections: [{ kind: "object", id: "mesh-a" }],
      select: useSelectionStore.getState().select,
      clear: useSelectionStore.getState().clear,
    });
  });

  it("clears selection on Escape when focus is not in an input", () => {
    renderHook(() => {
      useSelectionEscape();
    });
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    expect(useSelectionStore.getState().selection).toBeNull();
  });

  it("does not clear selection on Escape when an input is focused", () => {
    renderHook(() => {
      useSelectionEscape();
    });
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    expect(useSelectionStore.getState().selection).toEqual({
      kind: "object",
      id: "mesh-a",
    });
    input.remove();
  });
});