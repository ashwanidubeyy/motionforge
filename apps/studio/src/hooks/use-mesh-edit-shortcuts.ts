import { useEffect } from "react";
import { canEnterMeshEdit, toggleMeshEditMode } from "../actions/mesh-edit";
import { useMeshEditStore } from "../stores/mesh-edit-store";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return (
    target.closest("input, textarea, select, [contenteditable='true']") !== null
  );
}

export function useMeshEditShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Tab") {
        return;
      }
      if (isEditableTarget(event.target)) {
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