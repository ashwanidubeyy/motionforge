import { useEffect } from "react";
import { useMeshEditStore } from "../stores/mesh-edit-store";
import { objectIdOfSelection, useSelectionStore } from "../stores/selection-store";
import { usePlaybackStore } from "../stores/playback-store";
import { useViewportStore } from "../stores/viewport-store";

export function useMeshEditLifecycle(): void {
  useEffect(() => {
    const unsubscribeSelection = useSelectionStore.subscribe((state) => {
      const edit = useMeshEditStore.getState();
      if (!edit.active) {
        return;
      }
      const objectId = objectIdOfSelection(state.selection);
      if (objectId !== edit.objectId) {
        edit.exit();
      }
    });
    const unsubscribePlayback = usePlaybackStore.subscribe((state) => {
      if (state.mode !== "editing") {
        useMeshEditStore.getState().exit();
      }
    });
    const unsubscribeViewport = useViewportStore.subscribe((state) => {
      if (state.viewportMode === "interactionPreview") {
        useMeshEditStore.getState().exit();
      }
    });
    return () => {
      unsubscribeSelection();
      unsubscribePlayback();
      unsubscribeViewport();
    };
  }, []);
}