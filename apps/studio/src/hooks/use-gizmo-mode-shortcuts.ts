import { useEffect } from "react";
import {
  useViewportStore,
  type TransformGizmoMode,
} from "../stores/viewport-store";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return (
    target.closest("input, textarea, [contenteditable='true']") !== null
  );
}

function modeForKey(key: string): TransformGizmoMode | null {
  if (key === "w" || key === "W") {
    return "translate";
  }
  if (key === "e" || key === "E") {
    return "rotate";
  }
  if (key === "r" || key === "R") {
    return "scale";
  }
  return null;
}

export function useGizmoModeShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (isEditableTarget(event.target)) {
        return;
      }
      const mode = modeForKey(event.key);
      if (mode === null) {
        return;
      }
      event.preventDefault();
      useViewportStore.getState().setTransformMode(mode);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);
}