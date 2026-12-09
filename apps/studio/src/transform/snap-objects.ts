import type { SceneDocument, Vec3 } from "@motionforge/schema";
import type { Object3D } from "three";
import { objectIsLocked } from "../scene/object-lock";
import { readWorldPosition } from "../alignment/world-transform";
import { snapScalarToNearestWithinThreshold } from "./snap-transform";

function axisTargets(
  document: SceneDocument,
  objectMap: ReadonlyMap<string, Object3D>,
  excludeObjectId: string,
  axis: keyof Vec3,
): number[] {
  const values: number[] = [];
  for (const [objectId, object] of Object.entries(document.objects)) {
    if (objectId === excludeObjectId) {
      continue;
    }
    if (objectIsLocked(object)) {
      continue;
    }
    const object3D = objectMap.get(objectId);
    if (object3D === undefined) {
      continue;
    }
    const world = readWorldPosition(object3D);
    values.push(world[axis]);
  }
  return values;
}

export function snapWorldVec3ToObjectOrigins(params: {
  worldPosition: Vec3;
  objectId: string;
  document: SceneDocument;
  objectMap: ReadonlyMap<string, Object3D>;
  threshold: number;
}): Vec3 {
  const axes: (keyof Vec3)[] = ["x", "y", "z"];
  let next = params.worldPosition;
  for (const axis of axes) {
    const targets = axisTargets(
      params.document,
      params.objectMap,
      params.objectId,
      axis,
    );
    const snapped = snapScalarToNearestWithinThreshold(
      next[axis],
      targets,
      params.threshold,
    );
    if (snapped === next[axis]) {
      continue;
    }
    next = { ...next, [axis]: snapped };
  }
  return next;
}