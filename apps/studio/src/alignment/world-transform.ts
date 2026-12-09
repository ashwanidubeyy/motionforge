import type { Transform } from "@motionforge/schema";
import type { Object3D } from "three";
import { Vector3 } from "three";
import { readLocalTransformFromObject3D } from "../viewport/object-transform-io";

const worldPositionScratch = new Vector3();
const localPositionScratch = new Vector3();

export function readWorldPosition(object: Object3D): Vector3 {
  object.getWorldPosition(worldPositionScratch);
  return worldPositionScratch.clone();
}

export function localTransformWithWorldPosition(
  object: Object3D,
  worldPosition: Vector3,
): Transform {
  localPositionScratch.copy(worldPosition);
  if (object.parent !== null) {
    object.parent.worldToLocal(localPositionScratch);
  }
  const local = readLocalTransformFromObject3D(object);
  return {
    ...local,
    position: {
      x: localPositionScratch.x,
      y: localPositionScratch.y,
      z: localPositionScratch.z,
    },
  };
}