import type { Object3D } from "three";

/** Minimum absolute scale while dragging so Three.js never sees 0 / NaN. */
export const TRANSFORM_SCALE_DRAG_EPSILON = 0.001;

export function clampScaleComponentForDrag(value: number): number {
  if (!Number.isFinite(value)) {
    return TRANSFORM_SCALE_DRAG_EPSILON;
  }
  if (value === 0) {
    return TRANSFORM_SCALE_DRAG_EPSILON;
  }
  const sign = Math.sign(value);
  const magnitude = Math.abs(value);
  if (magnitude < TRANSFORM_SCALE_DRAG_EPSILON) {
    return sign * TRANSFORM_SCALE_DRAG_EPSILON;
  }
  return value;
}

export function sanitizeObject3DTransformForDrag(object: Object3D): void {
  object.scale.set(
    clampScaleComponentForDrag(object.scale.x),
    clampScaleComponentForDrag(object.scale.y),
    clampScaleComponentForDrag(object.scale.z),
  );
  if (!Number.isFinite(object.position.x)) {
    object.position.x = 0;
  }
  if (!Number.isFinite(object.position.y)) {
    object.position.y = 0;
  }
  if (!Number.isFinite(object.position.z)) {
    object.position.z = 0;
  }
  if (!Number.isFinite(object.rotation.x)) {
    object.rotation.x = 0;
  }
  if (!Number.isFinite(object.rotation.y)) {
    object.rotation.y = 0;
  }
  if (!Number.isFinite(object.rotation.z)) {
    object.rotation.z = 0;
  }
  object.updateMatrix();
  object.updateMatrixWorld(true);
}

export function objectHasFiniteWorldMatrix(object: Object3D): boolean {
  object.updateWorldMatrix(true, false);
  const elements = object.matrixWorld.elements;
  for (let index = 0; index < elements.length; index += 1) {
    if (!Number.isFinite(elements[index])) {
      return false;
    }
  }
  return true;
}