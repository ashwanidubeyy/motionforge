import type { ModelObject } from "@motionforge/schema";
import {
  Mesh,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";

type RuntimeMesh = Mesh<BufferGeometry, Material>;
import { assignMeshMaterial, type MaterialRegistry } from "./material-registry.js";

export function applyModelMaterials(
  root: Object3D,
  documentObject: ModelObject,
  registry: MaterialRegistry,
): void {
  const defaultMaterialId = documentObject.materialId;
  const overrideByMeshName = new Map(
    (documentObject.materialOverrides ?? []).map((entry) => [
      entry.meshName,
      entry.materialId,
    ]),
  );

  root.traverse((node) => {
    if (!(node instanceof Mesh)) {
      return;
    }
    const overrideId = overrideByMeshName.get(node.name);
    const materialId = overrideId ?? defaultMaterialId;
    if (materialId === undefined) {
      return;
    }
    assignMeshMaterial(node as RuntimeMesh, registry, materialId);
  });
}