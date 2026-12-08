import type { EvaluatedPose } from "@motionforge/animation";
import type { SceneDocument, Transform } from "@motionforge/schema";
import type { SceneHandle } from "./scene-handle.js";
import { applyTransformToObject3D } from "./transform.js";

function channelsToTransform(
  document: SceneDocument,
  objectId: string,
  channels: EvaluatedPose[string] | undefined,
): Transform | null {
  const object = document.objects[objectId];
  if (object === undefined) {
    return null;
  }
  const rest = object.transform;
  if (channels === undefined) {
    return rest;
  }
  return {
    position: channels.position ?? rest.position,
    rotation: channels.rotation ?? rest.rotation,
    scale: channels.scale ?? rest.scale,
  };
}

export function applyEvaluatedPose(
  handle: SceneHandle,
  document: SceneDocument,
  sample: EvaluatedPose,
): void {
  const targetIds = new Set<string>(Object.keys(sample));
  for (const objectId of Object.keys(document.objects)) {
    if (sample[objectId] !== undefined) {
      targetIds.add(objectId);
    }
  }

  for (const objectId of targetIds) {
    const object3D = handle.getObject(objectId);
    if (object3D === undefined) {
      continue;
    }
    const transform = channelsToTransform(document, objectId, sample[objectId]);
    if (transform === null) {
      continue;
    }
    applyTransformToObject3D(object3D, transform);
  }
}

export function restoreRestPose(
  handle: SceneHandle,
  document: SceneDocument,
  objectIds: Iterable<string>,
): void {
  for (const objectId of objectIds) {
    const object = document.objects[objectId];
    const object3D = handle.getObject(objectId);
    if (object === undefined || object3D === undefined) {
      continue;
    }
    applyTransformToObject3D(object3D, object.transform);
  }
}