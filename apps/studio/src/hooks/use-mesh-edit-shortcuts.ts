import { useEffect } from "react";
import { canEnterMeshEdit, toggleMeshEditMode } from "../actions/mesh-edit";
import {
  commitMeshEditDeleteSelection,
  commitMeshEditExtrudeFaces,
} from "../actions/mesh-edit-ops";
import type { MeshEditSelectionMode } from "../mesh-edit/mesh-edit-topology";
import { useMeshEditStore } from "../stores/mesh-edit-store";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return (
    target.closest("input, textarea, select, [contenteditable='true']") !== null
  );
}

const modeByDigit: Record<string, MeshEditSelectionMode> = {
  "1": "vertex",
  "2": "edge",
  "3": "face",
};

export function useMeshEditShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (isEditableTarget(event.target)) {
        return;
      }
      const mode = modeByDigit[event.key];
      if (mode !== undefined && useMeshEditStore.getState().active) {
        event.preventDefault();
        useMeshEditStore.getState().setSelectionMode(mode);
        return;
      }
      if (useMeshEditStore.getState().active) {
        if (event.key === "e" || event.key === "E") {
          if (useMeshEditStore.getState().selectionMode === "face") {
            event.preventDefault();
            commitMeshEditExtrudeFaces();
            return;
          }
        }
        if (event.key === "Backspace" || event.key === "Delete") {
          event.preventDefault();
          commitMeshEditDeleteSelection();
          return;
        }
      }
      if (event.key !== "Tab") {
        return;
      }
      if (!useMeshEditStore.getState().active && !canEnterMeshEdit()) {
        return;
      }
      event.preventDefault();
      toggleMeshEditMode();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);
}