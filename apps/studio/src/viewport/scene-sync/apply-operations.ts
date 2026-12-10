import type { SceneDocument } from "@motionforge/schema";
import type { SceneHandle } from "@motionforge/runtime";
import type { SceneOperation } from "./diff-scenes.js";

export type RebuildSceneHandle = (document: SceneDocument) => SceneHandle;

export type ApplyOperationsContext = {
  document: SceneDocument;
  rebuild: RebuildSceneHandle;
  onPatchFailure?: (reason: string) => void;
};

function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

function applyOne(handle: SceneHandle, operation: SceneOperation): void {
  switch (operation.type) {
    case "rebuild":
      return;
    case "add":
      handle.addObject(operation.object);
      return;
    case "remove":
      handle.removeObject(operation.id);
      return;
    case "updateTransform":
      handle.applyTransform(operation.id, operation.transform);
      return;
    case "replace":
      handle.replaceObject(operation.object);
      return;
    case "reparent":
      handle.reparentObject(operation.id, operation.parentId);
      return;
    case "rename":
      handle.renameObject(operation.id, operation.name);
      return;
    case "setVisible":
      handle.setObjectVisible(operation.id, operation.visible);
      return;
    case "replaceGeometry":
      handle.replaceGeometry(operation.id, operation.geometry);
      return;
    case "setObjectMaterial":
      handle.setObjectMaterial(operation.id, operation.materialId);
      return;
    case "updateMaterial":
      handle.updateMaterial(operation.material.id, operation.material);
      return;
    case "addLight":
      handle.addLight(operation.light);
      return;
    case "removeLight":
      handle.removeLight(operation.id);
      return;
    case "updateLight":
      handle.updateLight(operation.light);
      return;
    case "updateCamera":
      handle.updateCamera(operation.camera);
      return;
    case "setActiveCamera":
      handle.setActiveCamera(operation.camera);
      return;
    case "setBackground":
      handle.setBackgroundColor(operation.color);
      return;
    case "refreshAssets":
      return;
    case "updateShadows":
      handle.applyShadowSettings(operation.enabled);
      return;
    case "updateSceneEnvironment":
      return;
    default: {
      const unreachable: never = operation;
      throw new Error(`Unsupported scene operation ${String(unreachable)}`);
    }
  }
}

export function applyOperations(
  handle: SceneHandle,
  operations: SceneOperation[],
  context: ApplyOperationsContext,
): SceneHandle {
  if (operations.some((operation) => operation.type === "rebuild")) {
    handle.dispose();
    return context.rebuild(context.document);
  }
  try {
    for (const operation of operations) {
      applyOne(handle, operation);
    }
    return handle;
  } catch (error) {
    const reason = errorMessage(error);
    console.error("Scene patch failed; rebuilding viewport.", reason);
    context.onPatchFailure?.(reason);
    handle.dispose();
    return context.rebuild(context.document);
  }
}
