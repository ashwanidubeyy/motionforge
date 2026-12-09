import type { SceneObject, Vec3 } from "@motionforge/schema";
import type { Object3D } from "three";
import { Box3, Vector3 } from "three";

const pivotLocalScratch = new Vector3();
const pivotWorldScratch = new Vector3();
const proxyWorldScratch = new Vector3();
const objectWorldScratch = new Vector3();
const box = new Box3();

export function pivotOffsetVector(object: SceneObject): Vector3 {
  const offset = object.pivotOffset;
  if (offset === undefined) {
    return new Vector3(0, 0, 0);
  }
  return new Vector3(offset.x, offset.y, offset.z);
}

export function objectHasPivotOffset(
  object: SceneObject | undefined,
): object is SceneObject {
  if (object === undefined) {
    return false;
  }
  const offset = object.pivotOffset;
  if (offset === undefined) {
    return false;
  }
  return offset.x !== 0 || offset.y !== 0 || offset.z !== 0;
}

export function worldPositionOfPivot(
  object3D: Object3D,
  pivotLocal: Vector3,
): Vector3 {
  pivotLocalScratch.copy(pivotLocal);
  object3D.localToWorld(pivotLocalScratch);
  return pivotLocalScratch.clone();
}

export function syncPivotProxyWithObject(
  object3D: Object3D,
  pivotLocal: Vector3,
  proxy: Object3D,
): void {
  const pivotWorld = worldPositionOfPivot(object3D, pivotLocal);
  if (proxy.parent !== null) {
    proxy.parent.worldToLocal(pivotWorld);
  }
  proxy.position.copy(pivotWorld);
  proxy.quaternion.copy(object3D.quaternion);
  proxy.scale.copy(object3D.scale);
  proxy.updateMatrixWorld(true);
}

export function applyPivotProxyTranslationToObject(
  object3D: Object3D,
  pivotLocal: Vector3,
  proxy: Object3D,
): void {
  object3D.rotation.copy(proxy.rotation);
  object3D.scale.copy(proxy.scale);
  proxy.getWorldPosition(proxyWorldScratch);
  const pivotWorld = worldPositionOfPivot(object3D, pivotLocal);
  pivotWorldScratch.copy(proxyWorldScratch).sub(pivotWorld);
  object3D.getWorldPosition(objectWorldScratch);
  objectWorldScratch.add(pivotWorldScratch);
  if (object3D.parent !== null) {
    object3D.parent.worldToLocal(objectWorldScratch);
  }
  object3D.position.copy(objectWorldScratch);
  object3D.updateMatrixWorld(true);
  syncPivotProxyWithObject(object3D, pivotLocal, proxy);
}

export function computeLocalBBoxCenter(object3D: Object3D): Vec3 | null {
  box.makeEmpty();
  box.setFromObject(object3D);
  if (box.isEmpty()) {
    return null;
  }
  const center = new Vector3();
  box.getCenter(center);
  object3D.worldToLocal(center);
  if (
    !Number.isFinite(center.x) ||
    !Number.isFinite(center.y) ||
    !Number.isFinite(center.z)
  ) {
    return null;
  }
  return { x: center.x, y: center.y, z: center.z };
}