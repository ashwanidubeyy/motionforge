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

export function pruneSelectionToDocument(document: {
  objects: Record<string, unknown>;
}): void {
  const state = useSelectionStore.getState();
  const selectedObjectIds = state.selectedObjectIds.filter(
    (id) => document.objects[id] !== undefined,
  );
  const selectedObjectId =
    state.selectedObjectId !== null &&
    document.objects[state.selectedObjectId] !== undefined
      ? state.selectedObjectId
      : (selectedObjectIds[0] ?? null);
  const ids =
    selectedObjectIds.length > 0
      ? selectedObjectIds
      : selectedObjectId !== null
        ? [selectedObjectId]
        : [];
  if (
    selectedObjectId !== state.selectedObjectId ||
    ids.length !== state.selectedObjectIds.length ||
    ids.some((id, index) => id !== state.selectedObjectIds[index])
  ) {
    useSelectionStore.setState({
      selectedObjectId,
      selectedObjectIds: ids,
    });
  }
}

export function bindSelectionDocumentSync(): () => void {
  return useSceneStore.subscribe((state) => {
    pruneSelectionToDocument(state.document);
  });
}