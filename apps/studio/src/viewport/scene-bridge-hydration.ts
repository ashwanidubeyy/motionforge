import type { SceneOperation } from "./scene-sync/diff-scenes";

export function operationsNeedAssetHydration(
  operations: SceneOperation[],
): boolean {
  return operations.some((operation) => {
    switch (operation.type) {
      case "add":
        return operation.object.type === "model";
      case "replace":
        return true;
      case "updateMaterial":
      case "setObjectMaterial":
      case "refreshAssets":
      case "updateSceneEnvironment":
        return true;
      default:
        return false;
    }
  });
}