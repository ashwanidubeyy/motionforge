import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import {
  createRemoveAssetManifestEntryCommand,
  createSetMaterialFieldsCommand,
  createUpsertAssetManifestEntryCommand,
} from "@motionforge/editor";
import {
  findAssetManifestEntry,
  type MaterialTextureMapAssetField,
  type SceneDocument,
  type StandardMaterial,
} from "@motionforge/schema";
import {
  commitSceneTransaction,
  beginSceneTransaction,
  rollbackSceneTransaction,
  runSceneTransactionStep,
} from "./scene-command-executor";
import { ensureUniqueMaterialForMesh } from "./material-unique-for-mesh";
import {
  registerTextureUpload,
  releaseUploadedTexture,
} from "../assets/uploaded-texture-registry";
import { useSceneStore } from "../stores/scene-store";

function clearTextureField(
  material: StandardMaterial,
  field: MaterialTextureMapAssetField,
): StandardMaterial {
  const next: StandardMaterial = { ...material };
  delete next[field];
  return next;
}

export async function commitMaterialTextureUpload(
  objectId: string,
  field: MaterialTextureMapAssetField,
  file: File,
): Promise<CoreResult<SceneDocument>> {
  const unique = ensureUniqueMaterialForMesh(objectId);
  if (!unique.ok) {
    return unique;
  }
  const materialId = unique.data;
  const document = useSceneStore.getState().document;
  const material = document.materials[materialId];
  if (material === undefined) {
    return coreErr([
      { path: `materials.${materialId}`, message: "Unknown material id" },
    ]);
  }
  const previousAssetId = material[field];
  const registered = await registerTextureUpload(file);
  const manifestEntry = {
    id: registered.assetId,
    uri: registered.portableUri,
    kind: "texture" as const,
  };

  const opened = beginSceneTransaction("material-texture-upload");
  if (!opened.ok) {
    releaseUploadedTexture(registered.assetId);
    return opened;
  }

  const upsert = createUpsertAssetManifestEntryCommand(document, manifestEntry);
  if (!upsert.ok) {
    rollbackSceneTransaction();
    releaseUploadedTexture(registered.assetId);
    return coreErr(upsert.errors);
  }
  const steppedUpsert = runSceneTransactionStep(upsert.data);
  if (!steppedUpsert.ok) {
    rollbackSceneTransaction();
    releaseUploadedTexture(registered.assetId);
    return steppedUpsert;
  }

  const latest = useSceneStore.getState().document;
  const current = latest.materials[materialId];
  if (current === undefined) {
    rollbackSceneTransaction();
    releaseUploadedTexture(registered.assetId);
    return coreErr([
      { path: `materials.${materialId}`, message: "Unknown material id" },
    ]);
  }
  const nextMaterial: StandardMaterial = { ...current, [field]: registered.assetId };
  const fields = createSetMaterialFieldsCommand(latest, nextMaterial);
  if (!fields.ok) {
    rollbackSceneTransaction();
    releaseUploadedTexture(registered.assetId);
    return coreErr(fields.errors);
  }
  const steppedFields = runSceneTransactionStep(fields.data);
  if (!steppedFields.ok) {
    rollbackSceneTransaction();
    releaseUploadedTexture(registered.assetId);
    return steppedFields;
  }

  const committed = commitSceneTransaction();
  if (!committed.ok) {
    releaseUploadedTexture(registered.assetId);
    return committed;
  }

  if (
    typeof previousAssetId === "string" &&
    previousAssetId.length > 0 &&
    previousAssetId !== registered.assetId
  ) {
    const stillUsed = Object.values(committed.data.materials).some((entry) => {
      return (
        entry.mapAssetId === previousAssetId ||
        entry.roughnessMapAssetId === previousAssetId ||
        entry.metalnessMapAssetId === previousAssetId ||
        entry.normalMapAssetId === previousAssetId
      );
    });
    if (
      !stillUsed &&
      findAssetManifestEntry(committed.data.assetManifest, previousAssetId) !==
        undefined
    ) {
      releaseUploadedTexture(previousAssetId);
    }
  }

  return coreOk(committed.data);
}

export function clearMaterialTextureMap(
  objectId: string,
  field: MaterialTextureMapAssetField,
): CoreResult<SceneDocument> {
  const unique = ensureUniqueMaterialForMesh(objectId);
  if (!unique.ok) {
    return unique;
  }
  const materialId = unique.data;
  const document = useSceneStore.getState().document;
  const material = document.materials[materialId];
  if (material === undefined) {
    return coreErr([
      { path: `materials.${materialId}`, message: "Unknown material id" },
    ]);
  }
  const previousAssetId = material[field];
  if (typeof previousAssetId !== "string" || previousAssetId.length === 0) {
    return coreOk(document);
  }

  const opened = beginSceneTransaction("material-texture-clear");
  if (!opened.ok) {
    return opened;
  }

  const cleared = createSetMaterialFieldsCommand(
    document,
    clearTextureField(material, field),
  );
  if (!cleared.ok) {
    rollbackSceneTransaction();
    return coreErr(cleared.errors);
  }
  const steppedClear = runSceneTransactionStep(cleared.data);
  if (!steppedClear.ok) {
    rollbackSceneTransaction();
    return steppedClear;
  }

  const afterClear = useSceneStore.getState().document;
  const stillUsed = Object.values(afterClear.materials).some((entry) => {
    return (
      entry.mapAssetId === previousAssetId ||
      entry.roughnessMapAssetId === previousAssetId ||
      entry.metalnessMapAssetId === previousAssetId ||
      entry.normalMapAssetId === previousAssetId
    );
  });

  if (
    !stillUsed &&
    findAssetManifestEntry(afterClear.assetManifest, previousAssetId) !==
      undefined
  ) {
    const remove = createRemoveAssetManifestEntryCommand(
      afterClear,
      previousAssetId,
    );
    if (!remove.ok) {
      rollbackSceneTransaction();
      return coreErr(remove.errors);
    }
    const steppedRemove = runSceneTransactionStep(remove.data);
    if (!steppedRemove.ok) {
      rollbackSceneTransaction();
      return steppedRemove;
    }
    releaseUploadedTexture(previousAssetId);
  }

  return commitSceneTransaction();
}