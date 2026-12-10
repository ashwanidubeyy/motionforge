import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import {
  createRemoveAssetManifestEntryCommand,
  createSetEnvironmentCommand,
  createUpsertAssetManifestEntryCommand,
} from "@motionforge/editor";
import {
  findAssetManifestEntry,
  type SceneDocument,
} from "@motionforge/schema";
import {
  beginSceneTransaction,
  commitSceneTransaction,
  rollbackSceneTransaction,
  runSceneTransactionStep,
} from "./scene-command-executor";
import {
  registerTextureUpload,
  releaseUploadedTexture,
} from "../assets/uploaded-texture-registry";
import { useSceneStore } from "../stores/scene-store";

function previousEnvironmentAssetId(
  document: SceneDocument,
): string | undefined {
  const environment = document.settings.environment;
  if (environment === undefined || environment.kind !== "equirect") {
    return undefined;
  }
  return environment.mapAssetId;
}

export async function commitEnvironmentMapUpload(
  file: File,
): Promise<CoreResult<SceneDocument>> {
  const document = useSceneStore.getState().document;
  const previousAssetId = previousEnvironmentAssetId(document);
  const registered = await registerTextureUpload(file);
  const manifestEntry = {
    id: registered.assetId,
    uri: registered.portableUri,
    kind: "texture" as const,
  };

  const opened = beginSceneTransaction("environment-map-upload");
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
  const environment = createSetEnvironmentCommand(latest, {
    kind: "equirect",
    mapAssetId: registered.assetId,
  });
  if (!environment.ok) {
    rollbackSceneTransaction();
    releaseUploadedTexture(registered.assetId);
    return coreErr(environment.errors);
  }
  const steppedEnvironment = runSceneTransactionStep(environment.data);
  if (!steppedEnvironment.ok) {
    rollbackSceneTransaction();
    releaseUploadedTexture(registered.assetId);
    return steppedEnvironment;
  }

  const committed = commitSceneTransaction();
  if (!committed.ok) {
    releaseUploadedTexture(registered.assetId);
    return committed;
  }

  if (
    typeof previousAssetId === "string" &&
    previousAssetId.length > 0 &&
    previousAssetId !== registered.assetId &&
    findAssetManifestEntry(committed.data.assetManifest, previousAssetId) !==
      undefined
  ) {
    const remove = createRemoveAssetManifestEntryCommand(
      committed.data,
      previousAssetId,
    );
    if (remove.ok) {
      runSceneTransactionStep(remove.data);
      commitSceneTransaction();
      releaseUploadedTexture(previousAssetId);
    }
  }

  return coreOk(committed.data);
}

export function clearEnvironmentMap(): CoreResult<SceneDocument> {
  const document = useSceneStore.getState().document;
  const previousAssetId = previousEnvironmentAssetId(document);
  if (document.settings.environment === undefined) {
    return coreOk(document);
  }

  const opened = beginSceneTransaction("environment-map-clear");
  if (!opened.ok) {
    return opened;
  }

  const cleared = createSetEnvironmentCommand(document, undefined);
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
  if (
    typeof previousAssetId === "string" &&
    previousAssetId.length > 0 &&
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