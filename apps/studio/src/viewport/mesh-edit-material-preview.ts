import type { Material, Mesh } from "three";
import { DoubleSide } from "three";
import { findFirstMesh } from "./mesh-edit-geometry";
import { getActiveSceneHandle } from "./scene-bridge-registry";

const PREVIEW_FLAG = "meshEditDoubleSidedPreview";

type PreviewState = {
  objectId: string | null;
  originalMaterial: Material | null;
  previewMaterial: Material | null;
};

let previewState: PreviewState = {
  objectId: null,
  originalMaterial: null,
  previewMaterial: null,
};

function meshForObject(objectId: string): Mesh | null {
  const root = getActiveSceneHandle()?.objectMap.get(objectId);
  if (root === undefined) {
    return null;
  }
  return findFirstMesh(root);
}

export function syncMeshEditMaterialPreview(objectId: string): void {
  const mesh = meshForObject(objectId);
  if (mesh === null) {
    return;
  }
  const material = mesh.material;
  if (Array.isArray(material)) {
    return;
  }
  if (
    previewState.objectId === objectId &&
    previewState.previewMaterial !== null &&
    material === previewState.previewMaterial
  ) {
    return;
  }
  clearMeshEditMaterialPreview();
  const preview = material.clone();
  preview.side = DoubleSide;
  preview.userData[PREVIEW_FLAG] = true;
  mesh.material = preview;
  previewState = {
    objectId,
    originalMaterial: material,
    previewMaterial: preview,
  };
}

export function clearMeshEditMaterialPreview(): void {
  if (previewState.objectId === null) {
    return;
  }
  const mesh = meshForObject(previewState.objectId);
  if (
    mesh !== null &&
    !Array.isArray(mesh.material) &&
    previewState.previewMaterial !== null &&
    mesh.material === previewState.previewMaterial &&
    previewState.originalMaterial !== null
  ) {
    mesh.material = previewState.originalMaterial;
  }
  if (previewState.previewMaterial !== null) {
    previewState.previewMaterial.dispose();
  }
  previewState = {
    objectId: null,
    originalMaterial: null,
    previewMaterial: null,
  };
}