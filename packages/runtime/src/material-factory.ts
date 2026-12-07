import type { SceneDocument } from "@motionforge/schema";
import { MaterialRegistry } from "./material-registry.js";

export function createMaterialRegistry(
  document: Pick<SceneDocument, "materials">,
): MaterialRegistry {
  return new MaterialRegistry(document.materials);
}