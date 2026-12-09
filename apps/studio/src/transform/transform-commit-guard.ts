import { coreErr, type CoreResult } from "@motionforge/core";
import {
  createSetTransformCommand,
  type CommandDraft,
} from "@motionforge/editor";
import type {
  SceneDocument,
  Transform,
  TransformTrackProperty,
} from "@motionforge/schema";
import type { Object3D } from "three";
import { Vector3 } from "three";
import { UI } from "../constants/ui";
import {
  beginSceneTransaction,
  commitSceneTransaction,
  executeSceneCommand,
  rollbackSceneTransaction,
  runSceneTransactionStep,
} from "../actions/scene-command-executor";
import { syncTransformPropertyKeyframeAtPlayhead } from "../actions/sync-transform-keyframe-at-playhead";
import { activeClipAnimatesObjectTransform } from "../playback/defer-transform-patch-during-preview";
import { usePlaybackStore } from "../stores/playback-store";
import { useTimelineStore } from "../stores/timeline-store";
import type { TransformGizmoMode } from "../stores/viewport-store";
import { useViewportStore } from "../stores/viewport-store";
import {
  commitTransform,
  documentTransformForObject,
  type CommitTransformResult,
} from "../actions/commit-transform";
import { setGizmoPointerActive } from "../viewport/gizmo-pointer-guard";
import { EDITOR_GRID_CELL_SIZE } from "../viewport/editor-grid-config";
import { applyLocalTransformToObject3D } from "../viewport/object-transform-io";
import { getActiveSceneHandle } from "../viewport/scene-bridge-registry";
import { localTransformWithWorldPosition, readWorldPosition } from "../alignment/world-transform";
import { snapVec3ToGrid } from "./snap-transform";
import { snapWorldVec3ToObjectOrigins } from "./snap-objects";
import { objectIsLocked } from "../scene/object-lock";

export type TransformCommitGuardResult =
  | { kind: "applied" }
  | { kind: "no-change" }
  | {
      kind: "reverted";
      message: string;
      revertTransform: Transform;
    };

function gizmoModeToTrackProperty(
  mode: TransformGizmoMode,
): TransformTrackProperty {
  if (mode === "translate") {
    return "position";
  }
  if (mode === "rotate") {
    return "rotation";
  }
  return "scale";
}

function executeTransformWithOptionalClipSync(params: {
  objectId: string;
  transform: Transform;
  draft: CommandDraft;
}): CoreResult<SceneDocument> {
  const activeClipId = usePlaybackStore.getState().activeClipId;
  const shouldSyncClip =
    activeClipId !== null &&
    activeClipAnimatesObjectTransform(params.objectId);

  if (!shouldSyncClip) {
    return executeSceneCommand(params.draft);
  }

  const opened = beginSceneTransaction("gizmo transform");
  if (!opened.ok) {
    return opened;
  }

  const transformStep = runSceneTransactionStep(params.draft);
  if (!transformStep.ok) {
    rollbackSceneTransaction();
    return transformStep;
  }

  const property = gizmoModeToTrackProperty(
    useViewportStore.getState().transformMode,
  );
  const keySync = syncTransformPropertyKeyframeAtPlayhead({
    clipId: activeClipId,
    objectId: params.objectId,
    time: useTimelineStore.getState().playheadSeconds,
    property,
    transform: params.transform,
  });
  if (!keySync.ok) {
    rollbackSceneTransaction();
    return coreErr(keySync.errors);
  }

  return commitSceneTransaction();
}

function proposedTransformAfterSnap(params: {
  document: SceneDocument;
  objectId: string;
  object3D: Object3D;
  proposed: Transform;
}): Transform {
  const { transformMode, snapToGrid, snapToObjects } =
    useViewportStore.getState();
  if (transformMode !== "translate") {
    return params.proposed;
  }
  const worldPosition = readWorldPosition(params.object3D);
  let snapped = {
    x: worldPosition.x,
    y: worldPosition.y,
    z: worldPosition.z,
  };
  if (snapToGrid) {
    snapped = snapVec3ToGrid(snapped, EDITOR_GRID_CELL_SIZE);
  }
  if (snapToObjects) {
    const handle = getActiveSceneHandle();
    if (handle !== null) {
      snapped = snapWorldVec3ToObjectOrigins({
        worldPosition: snapped,
        objectId: params.objectId,
        document: params.document,
        objectMap: handle.objectMap,
        threshold: EDITOR_GRID_CELL_SIZE,
      });
    }
  }
  if (!snapToGrid && !snapToObjects) {
    return params.proposed;
  }
  const targetWorld = new Vector3(snapped.x, snapped.y, snapped.z);
  return localTransformWithWorldPosition(params.object3D, targetWorld);
}

export function handleTransformDragEnd(params: {
  document: SceneDocument;
  objectId: string;
  object3D: Object3D;
  proposed: Transform;
}): TransformCommitGuardResult {
  const sourceObject = params.document.objects[params.objectId];
  if (sourceObject !== undefined && objectIsLocked(sourceObject)) {
    const revertTransform = documentTransformForObject(
      params.document,
      params.objectId,
    );
    if (revertTransform !== null) {
      applyLocalTransformToObject3D(params.object3D, revertTransform);
    }
    return { kind: "no-change" };
  }
  const proposed = proposedTransformAfterSnap(params);
  const commitResult: CommitTransformResult = commitTransform(
    params.document,
    params.objectId,
    proposed,
  );
  if (commitResult.kind === "no-change") {
    return { kind: "no-change" };
  }
  if (commitResult.kind === "ok") {
    setGizmoPointerActive(false);
    const draft = createSetTransformCommand(
      params.document,
      commitResult.objectId,
      commitResult.transform,
    );
    if (!draft.ok) {
      const revertTransform = documentTransformForObject(
        params.document,
        params.objectId,
      );
      if (revertTransform === null) {
        return {
          kind: "reverted",
          message: UI.transform.invalidCommit,
          revertTransform: params.proposed,
        };
      }
      applyLocalTransformToObject3D(params.object3D, revertTransform);
      return {
        kind: "reverted",
        message: UI.transform.invalidCommit,
        revertTransform,
      };
    }
    const executed = executeTransformWithOptionalClipSync({
      objectId: commitResult.objectId,
      transform: commitResult.transform,
      draft: draft.data,
    });
    if (!executed.ok) {
      const revertTransform = documentTransformForObject(
        params.document,
        params.objectId,
      );
      if (revertTransform === null) {
        return {
          kind: "reverted",
          message: UI.transform.invalidCommit,
          revertTransform: params.proposed,
        };
      }
      applyLocalTransformToObject3D(params.object3D, revertTransform);
      return {
        kind: "reverted",
        message: UI.transform.invalidCommit,
        revertTransform,
      };
    }
    return { kind: "applied" };
  }
  const revertTransform = documentTransformForObject(
    params.document,
    params.objectId,
  );
  if (revertTransform === null) {
    return {
      kind: "reverted",
      message: UI.transform.invalidCommit,
      revertTransform: params.proposed,
    };
  }
  applyLocalTransformToObject3D(params.object3D, revertTransform);
  return {
    kind: "reverted",
    message: UI.transform.invalidCommit,
    revertTransform,
  };
}