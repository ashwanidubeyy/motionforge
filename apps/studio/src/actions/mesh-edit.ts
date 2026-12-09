import { ensureMeshGeometryBakedForEdit } from "./mesh-edit-geometry";
import { reportSceneActionError } from "./report-scene-action-error";
import { objectIsLocked } from "../scene/object-lock";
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
  return object?.type === "mesh" && !objectIsLocked(object);
}

export function exitMeshEditMode(): void {
  useMeshEditStore.getState().exit();
}

export function toggleMeshEditMode(): void {
  const state = useMeshEditStore.getState();
  if (state.active) {
    exitMeshEditMode();
    return;
  }
  const objectId = objectIdOfSelection(useSelectionStore.getState().selection);
  if (objectId === null) {
    return;
  }
  const object = useSceneStore.getState().document.objects[objectId];
  if (object?.type !== "mesh" || objectIsLocked(object)) {
    return;
  }
  const baked = ensureMeshGeometryBakedForEdit(objectId);
  if (!baked.ok) {
    reportSceneActionError(baked);
    return;
  }
  state.enter(objectId);
}