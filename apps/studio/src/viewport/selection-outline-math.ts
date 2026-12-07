import type { BoxHelper, Object3D } from "three";
import {
  objectHasFiniteWorldMatrix,
  sanitizeObject3DTransformForDrag,
} from "./transform-drag-sanitize";

export function bufferGeometryPositionsFinite(geometry: BoxHelper["geometry"]): boolean {
  const position = geometry.getAttribute("position");
  if (position === undefined) {
    return false;
  }
  const array = position.array;
  for (let index = 0; index < array.length; index += 1) {
    if (!Number.isFinite(array[index])) {
      return false;
    }
  }
  return true;
}

export function boundingSphereRadiusFinite(geometry: BoxHelper["geometry"]): boolean {
  if (!bufferGeometryPositionsFinite(geometry)) {
    return false;
  }
  geometry.computeBoundingSphere();
  return Number.isFinite(geometry.boundingSphere?.radius ?? Number.NaN);
}

export type SafeBoxHelperUpdateResult =
  | { kind: "updated" }
  | { kind: "skipped-invalid-target" }
  | { kind: "skipped-poisoned-output" };

export function safeUpdateBoxHelper(
  helper: BoxHelper,
  target: Object3D,
): SafeBoxHelperUpdateResult {
  sanitizeObject3DTransformForDrag(target);
  if (!objectHasFiniteWorldMatrix(target)) {
    return { kind: "skipped-invalid-target" };
  }
  helper.update();
  if (!bufferGeometryPositionsFinite(helper.geometry)) {
    return { kind: "skipped-poisoned-output" };
  }
  return { kind: "updated" };
}