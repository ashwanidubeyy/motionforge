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
import { applyLocalTransformToObject3D } from "../viewport/object-transform-io";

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

export function handleTransformDragEnd(params: {
  document: SceneDocument;
  objectId: string;
  object3D: Object3D;
  proposed: Transform;
}): TransformCommitGuardResult {
  const commitResult: CommitTransformResult = commitTransform(
    params.document,
    params.objectId,
    params.proposed,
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