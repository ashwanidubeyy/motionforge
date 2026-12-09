import { coreErr, type CoreResult } from "@motionforge/core";
import { createSetPivotOffsetCommand } from "@motionforge/editor";
import type { SceneDocument, Vec3 } from "@motionforge/schema";
import { getActiveSceneHandle } from "../viewport/scene-bridge-registry";
import { computeLocalBBoxCenter } from "../viewport/pivot-transform";
import { useSceneStore } from "../stores/scene-store";
import { executeSceneCommand } from "./scene-command-executor";

function runPivotCommand(
  objectId: string,
  after: Vec3 | null,
): CoreResult<SceneDocument> {
  const document = useSceneStore.getState().document;
  const draft = createSetPivotOffsetCommand(document, objectId, after);
  if (!draft.ok) {
    return draft;
  }
  return executeSceneCommand(draft.data);
}

export function setObjectPivotToOrigin(
  objectId: string,
): CoreResult<SceneDocument> {
  return runPivotCommand(objectId, null);
}

export function setObjectPivotToMeshCenter(
  objectId: string,
): CoreResult<SceneDocument> {
  const handle = getActiveSceneHandle();
  if (handle === null) {
    return coreErr([{ path: "viewport", message: "Viewport is not ready" }]);
  }
  const object3D = handle.objectMap.get(objectId);
  if (object3D === undefined) {
    return coreErr([
      { path: `objects.${objectId}`, message: "Object is not in the viewport" },
    ]);
  }
  const center = computeLocalBBoxCenter(object3D);
  if (center === null) {
    return coreErr([
      {
        path: `objects.${objectId}`,
        message: "Could not compute mesh bounds",
      },
    ]);
  }
  return runPivotCommand(objectId, center);
}