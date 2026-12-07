import type { SceneDocument, Transform } from "@motionforge/schema";
import { UI } from "../constants/ui";
import {
  applyCommitTransformResult,
  commitTransform,
  documentTransformForObject,
  type CommitTransformResult,
} from "../actions/commit-transform";
import { applyLocalTransformToObject3D } from "../viewport/object-transform-io";
import type { Object3D } from "three";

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
    applyCommitTransformResult(commitResult);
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