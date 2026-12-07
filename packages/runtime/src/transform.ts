import type { Transform } from "@motionforge/schema";
import type { Object3D } from "three";

export function applyTransformToObject3D(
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