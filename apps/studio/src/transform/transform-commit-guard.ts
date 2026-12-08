import { createSetTransformCommand } from "@motionforge/editor";
import type { SceneDocument, Transform } from "@motionforge/schema";
import type { Object3D } from "three";
import { UI } from "../constants/ui";
import { executeSceneCommand } from "../actions/scene-command-executor";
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
    const executed = executeSceneCommand(draft.data);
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