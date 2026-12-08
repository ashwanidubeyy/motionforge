import {
  createEmptyAnimations,
  validateSceneDocumentV2,
  type SceneDocument,
  type SceneDocumentV2,
} from "@motionforge/schema";

function migrateStrictV2(source: SceneDocumentV2): SceneDocument {
  return {
    schemaVersion: 3,
    metadata: { ...source.metadata },
    settings: { ...source.settings },
    cameras: structuredClone(source.cameras),
    activeCameraId: source.activeCameraId,
    lights: structuredClone(source.lights),
    materials: structuredClone(source.materials),
    objects: structuredClone(source.objects),
    rootIds: [...source.rootIds],
    assetManifest: source.assetManifest.map((entry) => ({ ...entry })),
    animations: createEmptyAnimations(),
  };
}

export function migrateDocumentV2ToV3(document: unknown): unknown {
  const validated = validateSceneDocumentV2(document);
  if (!validated.ok) {
    return { ok: false as const, errors: validated.errors };
  }
  return migrateStrictV2(validated.data);
}