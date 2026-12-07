import { useSceneStore } from "../stores/scene-store";
import { useSelectionStore } from "../stores/selection-store";

export function shouldClearSelectionForDocument(
  document: { objects: Record<string, unknown> },
  selectedObjectId: string | null,
): boolean {
  if (selectedObjectId === null) {
    return false;
  }
  return document.objects[selectedObjectId] === undefined;
}

export function bindSelectionDocumentSync(): () => void {
  return useSceneStore.subscribe((state) => {
    const selectedObjectId = useSelectionStore.getState().selectedObjectId;
    if (
      shouldClearSelectionForDocument(state.document, selectedObjectId)
    ) {
      useSelectionStore.getState().clear();
    }
  });
}