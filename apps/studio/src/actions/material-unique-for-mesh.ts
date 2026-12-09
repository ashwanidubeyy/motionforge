import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import { createAddMaterialAndAssignCommand } from "@motionforge/editor";
import type { SceneDocument, StandardMaterial } from "@motionforge/schema";
import { executeSceneCommand } from "./scene-command-executor";
import { useSceneStore } from "../stores/scene-store";

function createMaterialId(): string {
  return `material-${crypto.randomUUID()}`;
}

export function countMeshUsersOfMaterial(
  document: SceneDocument,
  materialId: string,
): number {
  let count = 0;
  for (const object of Object.values(document.objects)) {
    if (object.type === "mesh" && object.materialId === materialId) {
      count += 1;
    }
  }
  return count;
}

export function ensureUniqueMaterialForMesh(
  objectId: string,
): CoreResult<string> {
  const document = useSceneStore.getState().document;
  const object = document.objects[objectId];
  if (object === undefined) {
    return coreErr([{ path: `objects.${objectId}`, message: "Unknown object id" }]);
  }
  if (object.type !== "mesh") {
    return coreErr([{ path: `objects.${objectId}`, message: "Groups have no material" }]);
  }
  const { materialId } = object;
  if (countMeshUsersOfMaterial(document, materialId) <= 1) {
    return coreOk(materialId);
  }
  const source = document.materials[materialId];
  if (source === undefined) {
    return coreErr([
      { path: `materials.${materialId}`, message: "Unknown material id" },
    ]);
  }
  const objectLabel = object.name.trim().length > 0 ? object.name.trim() : objectId;
  const cloned: StandardMaterial = {
    ...source,
    id: createMaterialId(),
    name: `${source.name} · ${objectLabel}`,
  };
  const draft = createAddMaterialAndAssignCommand(document, objectId, cloned);
  if (!draft.ok) {
    return coreErr(draft.errors);
  }
  const executed = executeSceneCommand(draft.data);
  if (!executed.ok) {
    return coreErr(executed.errors);
  }
  return coreOk(cloned.id);
}