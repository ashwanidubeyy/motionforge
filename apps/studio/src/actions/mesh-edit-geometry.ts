import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import {
  arrowNudgeFromPressedKeys,
  KEYBOARD_TRANSLATE_STEP,
  KEYBOARD_TRANSLATE_STEP_LARGE,
} from "../transform/keyboard-transform-nudge";
import {
  healUnexpandedBufferGeometry,
  meshGeometryFromMesh,
} from "../mesh-edit/bake-mesh-geometry";
import { nudgeBufferGeometryVertices } from "../mesh-edit/mesh-edit-vertex-move";
import { useMeshEditStore } from "../stores/mesh-edit-store";
import { useSceneStore } from "../stores/scene-store";
import { useViewportStore } from "../stores/viewport-store";
import { EDITOR_GRID_CELL_SIZE } from "../viewport/editor-grid-config";
import { findFirstMesh } from "../viewport/mesh-edit-geometry";
import { requestViewportInvalidate } from "../playback/viewport-invalidate-registry";
import { getActiveSceneHandle } from "../viewport/scene-bridge-registry";
import { objectIsLocked } from "../scene/object-lock";
import { commitInspectorGeometry } from "./inspector-edits";
import { reportSceneActionError } from "./report-scene-action-error";

function translateStep(shiftKey: boolean): number {
  const { snapToGrid } = useViewportStore.getState();
  if (snapToGrid) {
    return EDITOR_GRID_CELL_SIZE;
  }
  return shiftKey ? KEYBOARD_TRANSLATE_STEP_LARGE : KEYBOARD_TRANSLATE_STEP;
}

export function ensureMeshGeometryBakedForEdit(
  objectId: string,
): CoreResult<SceneDocument> {
  const document = useSceneStore.getState().document;
  const object = document.objects[objectId];
  if (object === undefined) {
    return coreErr([{ path: `objects.${objectId}`, message: "Unknown object id" }]);
  }
  if (object.type !== "mesh") {
    return coreErr([{ path: `objects.${objectId}`, message: "Not a mesh" }]);
  }
  if (objectIsLocked(object)) {
    return coreErr([{ path: `objects.${objectId}`, message: "Object is locked" }]);
  }
  if (object.geometry.type === "buffer") {
    const healed = healUnexpandedBufferGeometry(object.geometry);
    if (healed !== null) {
      return commitInspectorGeometry(objectId, healed);
    }
    const handle = getActiveSceneHandle();
    const root = handle?.objectMap.get(objectId);
    const mesh = root === undefined ? null : findFirstMesh(root);
    if (mesh !== null) {
      const liveCount = mesh.geometry.attributes.position?.count ?? 0;
      const documentCount = object.geometry.positions.length / 3;
      if (liveCount !== documentCount) {
        return commitInspectorGeometry(objectId, meshGeometryFromMesh(mesh));
      }
    }
    return coreOk(document);
  }
  const handle = getActiveSceneHandle();
  const root = handle?.objectMap.get(objectId);
  const mesh = root === undefined ? null : findFirstMesh(root);
  if (mesh === null) {
    return coreErr([
      { path: `objects.${objectId}.geometry`, message: "Mesh not in viewport" },
    ]);
  }
  return commitInspectorGeometry(objectId, meshGeometryFromMesh(mesh));
}

export function applyMeshEditVertexNudge(
  pressed: ReadonlySet<string>,
  modifiers: { shiftKey: boolean; altKey: boolean },
): void {
  const edit = useMeshEditStore.getState();
  if (!edit.active || edit.objectId === null) {
    return;
  }
  if (edit.selectionMode !== "vertex") {
    return;
  }
  if (edit.selectedVertexIndices.length === 0) {
    return;
  }
  if (useViewportStore.getState().transformMode !== "translate") {
    return;
  }
  const input = arrowNudgeFromPressedKeys(pressed, {
    altKey: modifiers.altKey,
  });
  if (input === null) {
    return;
  }
  const step = translateStep(modifiers.shiftKey);
  const document = useSceneStore.getState().document;
  const object = document.objects[edit.objectId];
  if (object?.type !== "mesh" || objectIsLocked(object)) {
    return;
  }
  const nextGeometry = nudgeBufferGeometryVertices(
    object.geometry,
    edit.selectedVertexIndices,
    {
      x: input.dx * step,
      y: input.dy * step,
      z: input.dz * step,
    },
  );
  if (nextGeometry === null) {
    return;
  }
  const committed = commitInspectorGeometry(edit.objectId, nextGeometry);
  reportSceneActionError(committed);
  if (committed.ok) {
    requestViewportInvalidate();
  }
}