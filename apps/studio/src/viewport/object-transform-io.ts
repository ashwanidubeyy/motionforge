import type { Transform } from "@motionforge/schema";
import type { Object3D } from "three";

export function readLocalTransformFromObject3D(object: Object3D): Transform {
  return {
    position: {
      x: object.position.x,
      y: object.position.y,
      z: object.position.z,
    },
    rotation: {
      x: object.rotation.x,
      y: object.rotation.y,
      z: object.rotation.z,
    },
    scale: {
      x: object.scale.x,
      y: object.scale.y,
      z: object.scale.z,
    },
  };
}

export function applyLocalTransformToObject3D(
  object: Object3D,
  transform: Transform,
): void {
  object.position.set(
    transform.position.x,
    transform.position.y,
    transform.position.z,
  );
  object.scale.set(transform.scale.x, transform.scale.y, transform.scale.z);
  object.rotation.set(
    transform.rotation.x,
    transform.rotation.y,
    transform.rotation.z,
    "XYZ",
  );
}