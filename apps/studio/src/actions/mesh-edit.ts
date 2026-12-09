import { useMeshEditStore } from "../stores/mesh-edit-store";
import { objectIdOfSelection, useSelectionStore } from "../stores/selection-store";
import { useSceneStore } from "../stores/scene-store";

export function canEnterMeshEdit(): boolean {
  const selection = useSelectionStore.getState().selection;
  const objectId = objectIdOfSelection(selection);
  if (objectId === null) {
    return false;
  }
  const object = useSceneStore.getState().document.objects[objectId];
  return object?.type === "mesh";
}

export function toggleMeshEditMode(): void {
  const state = useMeshEditStore.getState();
  if (state.active) {
    state.exit();
    return;
  }
  const objectId = objectIdOfSelection(useSelectionStore.getState().selection);
  if (objectId === null) {
    return;
  }
  const object = useSceneStore.getState().document.objects[objectId];
  if (object?.type !== "mesh") {
    return;
  }
  state.enter(objectId);
}