import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import {
  createApplyObjectTransformsCommand,
  type ObjectTransformChange,
} from "@motionforge/editor";
import type { SceneDocument } from "@motionforge/schema";
import { Vector3 } from "three";
import {
  alignTargetScalar,
  distributeTargets,
  type AlignAxis,
  type AlignMode,
} from "../alignment/align-math";
import {
  localTransformWithWorldPosition,
  readWorldPosition,
} from "../alignment/world-transform";
import { objectIsLocked } from "../scene/object-lock";
import { useSceneStore } from "../stores/scene-store";
import { getActiveSceneHandle } from "../viewport/scene-bridge-registry";
import { executeSceneCommand } from "./scene-command-executor";

function axisValue(position: Vector3, axis: AlignAxis): number {
  if (axis === "x") {
    return position.x;
  }
  if (axis === "y") {
    return position.y;
  }
  return position.z;
}

function axisVector(
  position: Vector3,
  axis: AlignAxis,
  value: number,
): Vector3 {
  return new Vector3(
    axis === "x" ? value : position.x,
    axis === "y" ? value : position.y,
    axis === "z" ? value : position.z,
  );
}

function movableObjectIds(
  document: SceneDocument,
  objectIds: string[],
): string[] {
  return objectIds.filter((id) => {
    const object = document.objects[id];
    if (object === undefined) {
      return false;
    }
    return !objectIsLocked(object);
  });
}

function buildTransformChanges(
  document: SceneDocument,
  objectIds: string[],
  computeWorldTarget: (
    id: string,
    world: Vector3,
  ) => Vector3 | null,
): CoreResult<ObjectTransformChange[]> {
  const handle = getActiveSceneHandle();
  if (handle === null) {
    return coreErr([
      { path: "viewport", message: "Viewport is not ready" },
    ]);
  }
  const changes: ObjectTransformChange[] = [];
  for (const objectId of objectIds) {
    const documentObject = document.objects[objectId];
    if (documentObject === undefined) {
      continue;
    }
    const object3D = handle.objectMap.get(objectId);
    if (object3D === undefined) {
      return coreErr([
        { path: `objects.${objectId}`, message: "Object is not in the viewport" },
      ]);
    }
    const world = readWorldPosition(object3D);
    const targetWorld = computeWorldTarget(objectId, world);
    if (targetWorld === null) {
      continue;
    }
    const after = localTransformWithWorldPosition(object3D, targetWorld);
    if (
      documentObject.transform.position.x === after.position.x &&
      documentObject.transform.position.y === after.position.y &&
      documentObject.transform.position.z === after.position.z
    ) {
      continue;
    }
    changes.push({
      objectId,
      before: documentObject.transform,
      after,
    });
  }
  if (changes.length === 0) {
    return coreErr([
      { path: "applyObjectTransforms", message: "No position changes" },
    ]);
  }
  return coreOk(changes);
}

function runTransformChanges(
  changes: ObjectTransformChange[],
): CoreResult<SceneDocument> {
  const document = useSceneStore.getState().document;
  const draft = createApplyObjectTransformsCommand(document, changes);
  if (!draft.ok) {
    return draft;
  }
  return executeSceneCommand(draft.data);
}

export function alignHierarchyObjects(
  objectIds: string[],
  axis: AlignAxis,
  mode: AlignMode,
): CoreResult<SceneDocument> {
  const document = useSceneStore.getState().document;
  const movable = movableObjectIds(document, objectIds);
  if (movable.length < 2) {
    return coreErr([
      {
        path: "alignObjects",
        message: "Select at least two unlocked objects to align",
      },
    ]);
  }
  const worlds = new Map<string, Vector3>();
  const handle = getActiveSceneHandle();
  if (handle === null) {
    return coreErr([
      { path: "viewport", message: "Viewport is not ready" },
    ]);
  }
  for (const id of movable) {
    const object3D = handle.objectMap.get(id);
    if (object3D === undefined) {
      return coreErr([
        { path: `objects.${id}`, message: "Object is not in the viewport" },
      ]);
    }
    worlds.set(id, readWorldPosition(object3D));
  }
  const axisValues = movable.map((id) => {
    const world = worlds.get(id);
    if (world === undefined) {
      return 0;
    }
    return axisValue(world, axis);
  });
  const targetScalar = alignTargetScalar(axisValues, mode);
  if (targetScalar === null) {
    return coreErr([
      { path: "alignObjects", message: "Nothing to align" },
    ]);
  }
  const built = buildTransformChanges(document, movable, (_id, world) =>
    axisVector(world, axis, targetScalar),
  );
  if (!built.ok) {
    return built;
  }
  return runTransformChanges(built.data);
}

export function distributeHierarchyObjects(
  objectIds: string[],
  axis: AlignAxis,
): CoreResult<SceneDocument> {
  const document = useSceneStore.getState().document;
  const movable = movableObjectIds(document, objectIds);
  if (movable.length < 2) {
    return coreErr([
      {
        path: "distributeObjects",
        message: "Select at least two unlocked objects to distribute",
      },
    ]);
  }
  const handle = getActiveSceneHandle();
  if (handle === null) {
    return coreErr([
      { path: "viewport", message: "Viewport is not ready" },
    ]);
  }
  const entries: { id: string; value: number }[] = [];
  for (const id of movable) {
    const object3D = handle.objectMap.get(id);
    if (object3D === undefined) {
      return coreErr([
        { path: `objects.${id}`, message: "Object is not in the viewport" },
      ]);
    }
    entries.push({
      id,
      value: axisValue(readWorldPosition(object3D), axis),
    });
  }
  const targets = distributeTargets(entries);
  if (targets.size === 0) {
    return coreErr([
      {
        path: "distributeObjects",
        message: "Objects already share the same position on this axis",
      },
    ]);
  }
  const built = buildTransformChanges(document, movable, (id, world) => {
    const targetScalar = targets.get(id);
    if (targetScalar === undefined) {
      return null;
    }
    return axisVector(world, axis, targetScalar);
  });
  if (!built.ok) {
    return built;
  }
  return runTransformChanges(built.data);
}