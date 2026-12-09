import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import type { SceneDocument, Transform } from "@motionforge/schema";
import { Vector3 } from "three";
import { localTransformWithWorldPosition, readWorldPosition } from "../alignment/world-transform";
import { degreesToRadians } from "../inspector/angle-units";
import { objectIsLocked } from "../scene/object-lock";
import { usePlaybackStore } from "../stores/playback-store";
import { useSceneStore } from "../stores/scene-store";
import { useSelectionStore } from "../stores/selection-store";
import {
  useViewportStore,
  type TransformGizmoMode,
} from "../stores/viewport-store";
import { EDITOR_GRID_CELL_SIZE } from "../viewport/editor-grid-config";
import { getActiveSceneHandle } from "../viewport/scene-bridge-registry";
import { snapVec3ToGrid } from "../transform/snap-transform";
import {
  arrowNudgeFromPressedKeys,
  KEYBOARD_ROTATE_STEP_DEGREES,
  KEYBOARD_SCALE_STEP,
  KEYBOARD_TRANSLATE_STEP,
  KEYBOARD_TRANSLATE_STEP_LARGE,
  nudgeTransformLocal,
  type ArrowNudgeInput,
} from "../transform/keyboard-transform-nudge";
import { applyMeshEditVertexNudge } from "./mesh-edit-geometry";
import { commitInspectorTransform } from "./inspector-edits";
import { reportSceneActionError } from "./report-scene-action-error";
import { useMeshEditStore } from "../stores/mesh-edit-store";

const worldDeltaScratch = new Vector3();
const worldPositionScratch = new Vector3();

function selectedObjectIds(): string[] {
  const { selection, selections } = useSelectionStore.getState();
  const fromList = selections
    .filter((item) => item.kind === "object")
    .map((item) => item.id);
  if (fromList.length > 0) {
    return fromList;
  }
  if (selection?.kind === "object") {
    return [selection.id];
  }
  return [];
}

function translateStep(shiftKey: boolean): number {
  const { snapToGrid } = useViewportStore.getState();
  if (snapToGrid) {
    return EDITOR_GRID_CELL_SIZE;
  }
  return shiftKey ? KEYBOARD_TRANSLATE_STEP_LARGE : KEYBOARD_TRANSLATE_STEP;
}

function modeAllowsNudge(mode: TransformGizmoMode, selectionKind: string | undefined): boolean {
  if (selectionKind === "light" && mode === "rotate") {
    return false;
  }
  if (selectionKind === "camera" && (mode === "rotate" || mode === "scale")) {
    return false;
  }
  return true;
}

function nudgeTransformWorld(
  objectId: string,
  transform: Transform,
  mode: TransformGizmoMode,
  input: ArrowNudgeInput,
  translateStepSize: number,
): Transform | null {
  const handle = getActiveSceneHandle();
  if (handle === null) {
    return nudgeTransformLocal(transform, mode, input, translateStepSize);
  }
  const object3D = handle.objectMap.get(objectId);
  if (object3D === undefined) {
    return nudgeTransformLocal(transform, mode, input, translateStepSize);
  }
  if (mode === "translate") {
    worldDeltaScratch.set(
      input.dx * translateStepSize,
      input.dy * translateStepSize,
      input.dz * translateStepSize,
    );
    const world = readWorldPosition(object3D);
    worldPositionScratch.copy(world).add(worldDeltaScratch);
    let snapped = {
      x: worldPositionScratch.x,
      y: worldPositionScratch.y,
      z: worldPositionScratch.z,
    };
    if (useViewportStore.getState().snapToGrid) {
      snapped = snapVec3ToGrid(snapped, EDITOR_GRID_CELL_SIZE);
    }
    worldPositionScratch.set(snapped.x, snapped.y, snapped.z);
    return localTransformWithWorldPosition(object3D, worldPositionScratch);
  }
  const rotateStep = degreesToRadians(KEYBOARD_ROTATE_STEP_DEGREES);
  if (mode === "rotate") {
    return {
      ...transform,
      rotation: {
        x: transform.rotation.x + input.dz * rotateStep,
        y: transform.rotation.y + input.dx * rotateStep,
        z: transform.rotation.z + input.dy * rotateStep,
      },
    };
  }
  let scale = transform.scale;
  const applyScaleAxis = (axis: "x" | "y" | "z", delta: number): boolean => {
    if (delta === 0) {
      return true;
    }
    const next = scale[axis] + delta;
    if (next <= 0 || !Number.isFinite(next)) {
      return false;
    }
    scale = { ...scale, [axis]: next };
    return true;
  };
  if (!applyScaleAxis("x", input.dx * KEYBOARD_SCALE_STEP)) {
    return null;
  }
  if (!applyScaleAxis("z", input.dz * KEYBOARD_SCALE_STEP)) {
    return null;
  }
  if (!applyScaleAxis("y", input.dy * KEYBOARD_SCALE_STEP)) {
    return null;
  }
  return { ...transform, scale };
}

function nudgeObjectTransform(
  document: SceneDocument,
  objectId: string,
  mode: TransformGizmoMode,
  input: ArrowNudgeInput,
  translateStepSize: number,
): CoreResult<SceneDocument> {
  const object = document.objects[objectId];
  if (object === undefined || objectIsLocked(object)) {
    return coreOk(document);
  }
  const space = useViewportStore.getState().transformSpace;
  const nextTransform =
    space === "world" && mode === "translate"
      ? nudgeTransformWorld(
          objectId,
          object.transform,
          mode,
          input,
          translateStepSize,
        )
      : nudgeTransformLocal(
          object.transform,
          mode,
          input,
          translateStepSize,
        );
  if (nextTransform === null) {
    return coreErr([
      { path: `objects.${objectId}.transform`, message: "Invalid scale" },
    ]);
  }
  return commitInspectorTransform(objectId, nextTransform);
}

export function applyKeyboardTransformNudge(
  pressed: ReadonlySet<string>,
  modifiers: { shiftKey: boolean; altKey: boolean },
): void {
  if (usePlaybackStore.getState().mode !== "editing") {
    return;
  }
  if (useViewportStore.getState().viewportMode === "interactionPreview") {
    return;
  }
  const input = arrowNudgeFromPressedKeys(pressed, {
    altKey: modifiers.altKey,
  });
  if (input === null) {
    return;
  }
  if (useMeshEditStore.getState().active) {
    applyMeshEditVertexNudge(pressed, modifiers);
    return;
  }
  const mode = useViewportStore.getState().transformMode;
  const selectionKind = useSelectionStore.getState().selection?.kind;
  if (!modeAllowsNudge(mode, selectionKind)) {
    return;
  }
  const objectIds = selectedObjectIds();
  if (objectIds.length === 0) {
    return;
  }
  const stepSize = translateStep(modifiers.shiftKey);
  let document = useSceneStore.getState().document;
  for (const objectId of objectIds) {
    const result = nudgeObjectTransform(document, objectId, mode, input, stepSize);
    if (!result.ok) {
      reportSceneActionError(result);
      return;
    }
    document = result.data;
  }
}