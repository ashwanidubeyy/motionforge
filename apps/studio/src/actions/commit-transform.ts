import { setObjectTransform, type CoreError } from "@motionforge/core";
import type { SceneDocument, Transform } from "@motionforge/schema";
import { useSceneStore } from "../stores/scene-store";

function transformsEqual(left: Transform, right: Transform): boolean {
  return (
    left.position.x === right.position.x &&
    left.position.y === right.position.y &&
    left.position.z === right.position.z &&
    left.rotation.x === right.rotation.x &&
    left.rotation.y === right.rotation.y &&
    left.rotation.z === right.rotation.z &&
    left.scale.x === right.scale.x &&
    left.scale.y === right.scale.y &&
    left.scale.z === right.scale.z
  );
}

function scaleHasInvalidComponent(transform: Transform): CoreError | null {
  for (const axis of ["x", "y", "z"] as const) {
    const value = transform.scale[axis];
    if (!Number.isFinite(value)) {
      return {
        path: `transform.scale.${axis}`,
        message: "Expected a finite number",
      };
    }
    if (value === 0) {
      return {
        path: `transform.scale.${axis}`,
        message: "Expected a non-zero number",
      };
    }
  }
  return null;
}

function positionRotationFinite(transform: Transform): CoreError | null {
  for (const field of ["position", "rotation"] as const) {
    for (const axis of ["x", "y", "z"] as const) {
      const value = transform[field][axis];
      if (!Number.isFinite(value)) {
        return {
          path: `transform.${field}.${axis}`,
          message: "Expected a finite number",
        };
      }
    }
  }
  return null;
}

export type CommitTransformResult =
  | { kind: "no-change" }
  | { kind: "ok"; document: SceneDocument }
  | { kind: "error"; errors: CoreError[] };

export function commitTransform(
  document: SceneDocument,
  objectId: string,
  transform: Transform,
): CommitTransformResult {
  const existing = document.objects[objectId];
  if (existing === undefined) {
    return {
      kind: "error",
      errors: [
        { path: `objects.${objectId}`, message: "Unknown object id" },
      ],
    };
  }
  if (transformsEqual(existing.transform, transform)) {
    return { kind: "no-change" };
  }
  const scaleError = scaleHasInvalidComponent(transform);
  if (scaleError !== null) {
    return { kind: "error", errors: [scaleError] };
  }
  const finiteError = positionRotationFinite(transform);
  if (finiteError !== null) {
    return { kind: "error", errors: [finiteError] };
  }
  const result = setObjectTransform(document, objectId, transform);
  if (!result.ok) {
    return { kind: "error", errors: result.errors };
  }
  return { kind: "ok", document: result.data };
}

export function documentTransformForObject(
  document: SceneDocument,
  objectId: string,
): Transform | null {
  return document.objects[objectId]?.transform ?? null;
}

export function applyCommitTransformResult(result: CommitTransformResult): void {
  if (result.kind === "ok") {
    useSceneStore.getState().setDocument(result.document);
  }
}