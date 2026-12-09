import {
  createDefaultPhysics,
  createEmptyEffects,
  createEmptyInteractions,
  validateSceneDocumentV3,
  type SceneDocument,
  type SceneDocumentV3,
} from "@motionforge/schema";

function migrateStrictV3(source: SceneDocumentV3): SceneDocument {
  return {
    schemaVersion: 4,
    metadata: { ...source.metadata },
    settings: { ...source.settings },
    cameras: structuredClone(source.cameras),
    activeCameraId: source.activeCameraId,
    lights: structuredClone(source.lights),
    materials: structuredClone(source.materials),
    objects: structuredClone(source.objects),
    rootIds: [...source.rootIds],
    assetManifest: source.assetManifest.map((entry) => ({ ...entry })),
    animations: structuredClone(source.animations),
    interactions: createEmptyInteractions(),
    physics: createDefaultPhysics(),
    effects: createEmptyEffects(),
    collections: {},
  };
}

export function migrateDocumentV3ToV4(document: unknown): unknown {
  const validated = validateSceneDocumentV3(document);
  if (!validated.ok) {
    return { ok: false as const, errors: validated.errors };
  }
  return migrateStrictV3(validated.data);
}