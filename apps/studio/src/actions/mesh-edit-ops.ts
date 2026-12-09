import {
  DEFAULT_EXTRUDE_DISTANCE,
  deleteSelectedBufferGeometry,
  extrudeBufferGeometryFaces,
} from "../mesh-edit/mesh-edit-buffer-ops";
import { useMeshEditStore } from "../stores/mesh-edit-store";
import { useSceneStore } from "../stores/scene-store";
import { requestViewportInvalidate } from "../playback/viewport-invalidate-registry";
import { objectIsLocked } from "../scene/object-lock";
import { commitInspectorGeometry } from "./inspector-edits";
import { reportSceneActionError } from "./report-scene-action-error";

function meshEditObjectId(): string | null {
  const edit = useMeshEditStore.getState();
  if (!edit.active || edit.objectId === null) {
    return null;
  }
  const object = useSceneStore.getState().document.objects[edit.objectId];
  if (object?.type !== "mesh" || objectIsLocked(object)) {
    return null;
  }
  return edit.objectId;
}

function hasSelectionForDelete(edit: ReturnType<typeof useMeshEditStore.getState>): boolean {
  if (edit.selectionMode === "face") {
    return edit.selectedFaceIndices.length > 0;
  }
  if (edit.selectionMode === "edge") {
    return edit.selectedEdgeKeys.length > 0;
  }
  return edit.selectedVertexIndices.length > 0;
}

export function commitMeshEditExtrudeFaces(
  distance: number = DEFAULT_EXTRUDE_DISTANCE,
): void {
  const edit = useMeshEditStore.getState();
  if (!edit.active || edit.selectionMode !== "face") {
    return;
  }
  if (edit.selectedFaceIndices.length === 0) {
    return;
  }
  const objectId = meshEditObjectId();
  if (objectId === null) {
    return;
  }
  const object = useSceneStore.getState().document.objects[objectId];
  if (object?.type !== "mesh") {
    return;
  }
  const nextGeometry = extrudeBufferGeometryFaces(
    object.geometry,
    edit.selectedFaceIndices,
    distance,
  );
  if (nextGeometry === null) {
    return;
  }
  const committed = commitInspectorGeometry(objectId, nextGeometry);
  reportSceneActionError(committed);
  if (committed.ok) {
    useMeshEditStore.setState({
      selectedFaceIndices: [],
      selectedVertexIndices: [],
      selectedEdgeKeys: [],
    });
    requestViewportInvalidate();
  }
}

export function commitMeshEditDeleteSelection(): void {
  const edit = useMeshEditStore.getState();
  if (!edit.active || !hasSelectionForDelete(edit)) {
    return;
  }
  const objectId = meshEditObjectId();
  if (objectId === null) {
    return;
  }
  const object = useSceneStore.getState().document.objects[objectId];
  if (object?.type !== "mesh") {
    return;
  }
  const nextGeometry = deleteSelectedBufferGeometry(
    object.geometry,
    edit.selectionMode,
    edit.selectedVertexIndices,
    edit.selectedEdgeKeys,
    edit.selectedFaceIndices,
  );
  if (nextGeometry === null) {
    return;
  }
  const committed = commitInspectorGeometry(objectId, nextGeometry);
  reportSceneActionError(committed);
  if (committed.ok) {
    useMeshEditStore.setState({
      selectedFaceIndices: [],
      selectedVertexIndices: [],
      selectedEdgeKeys: [],
    });
    requestViewportInvalidate();
  }
}