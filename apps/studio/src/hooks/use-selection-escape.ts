import { useEffect } from "react";
import { useSelectionStore } from "../stores/selection-store";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return (
    target.closest("input, textarea, [contenteditable='true']") !== null
  );
}

export function useSelectionEscape(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") {
        return;
      }
      if (isEditableTarget(event.target)) {
        return;
      }
      useSelectionStore.getState().clear();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);
}