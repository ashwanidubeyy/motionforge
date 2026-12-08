import { useEffect } from "react";
import {
  redoSceneEdit,
  undoSceneEdit,
} from "../actions/scene-command-executor";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return (
    target.closest("input, textarea, select, [contenteditable='true']") !== null
  );
}

function shouldHandleUndoRedo(event: KeyboardEvent): boolean {
  if (isEditableTarget(event.target)) {
    return false;
  }
  if (!event.metaKey && !event.ctrlKey) {
    return false;
  }
  return true;
}

export function useHistoryShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (!shouldHandleUndoRedo(event)) {
        return;
      }
      const key = event.key.toLowerCase();
      const shift = event.shiftKey;
      if (key === "z" && shift) {
        event.preventDefault();
        redoSceneEdit();
        return;
      }
      if (key === "y" && !shift) {
        event.preventDefault();
        redoSceneEdit();
        return;
      }
      if (key === "z" && !shift) {
        event.preventDefault();
        undoSceneEdit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);
}
