import type { SceneDocument } from "@motionforge/schema";
import type { SceneHandle } from "@motionforge/runtime";
import type { SceneOperation } from "./diff-scenes.js";

export type RebuildSceneHandle = (document: SceneDocument) => SceneHandle;

export type ApplyOperationsContext = {
  document: SceneDocument;
  rebuild: RebuildSceneHandle;
};

export function applyOperations(
  handle: SceneHandle,
  operations: SceneOperation[],
  context: ApplyOperationsContext,
): SceneHandle {
  for (const operation of operations) {
    if (operation.type === "rebuild") {
      handle.dispose();
      return context.rebuild(context.document);
    }
    if (operation.type === "add") {
      handle.addObject(operation.object);
      continue;
    }
    if (operation.type === "remove") {
      handle.removeObject(operation.id);
      continue;
    }
    if (operation.type === "updateTransform") {
      handle.applyTransform(operation.id, operation.transform);
      continue;
    }
    if (operation.type === "replace") {
      handle.replaceObject(operation.object);
      continue;
    }
    if (operation.type === "reparent") {
      handle.reparentObject(operation.id, operation.parentId);
    }
  }
  return handle;
}