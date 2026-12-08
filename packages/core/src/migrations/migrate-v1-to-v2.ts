import {
  DEFAULT_MATERIAL_ID,
  defaultStandardMaterialRecord,
  migratedDirectionalLightPosition,
  migratedDirectionalLightTarget,
  validateSceneDocumentV1,
  type SceneDocument,
  type SceneDocumentV1,
  type SceneLight,
} from "@motionforge/schema";

function migrateLightsStrict(
  lights: SceneDocumentV1["lights"],
): SceneDocument["lights"] {
  const next: SceneDocument["lights"] = {};
  for (const lightId of Object.keys(lights)) {
    const light = lights[lightId];
    if (light === undefined) {
      continue;
    }
    if (light.type === "ambient") {
      next[lightId] = light;
      continue;
    }
    const migrated: Extract<SceneLight, { type: "directional" }> = {
      ...light,
      position: { ...migratedDirectionalLightPosition },
      target: { ...migratedDirectionalLightTarget },
    };
    next[lightId] = migrated;
  }
  return next;
}

function migrateStrictV1(source: SceneDocumentV1): SceneDocument {
  const objects: SceneDocument["objects"] = {};
  for (const objectId of Object.keys(source.objects)) {
    const mesh = source.objects[objectId];
    if (mesh === undefined) {
      continue;
    }
    objects[objectId] = {
      ...mesh,
      materialId: DEFAULT_MATERIAL_ID,
    };
  }

  return {
    schemaVersion: 2,
    metadata: { ...source.metadata },
    settings: { ...source.settings },
    cameras: structuredClone(source.cameras),
    activeCameraId: source.activeCameraId,
    lights: migrateLightsStrict(source.lights),
    materials: {
      [DEFAULT_MATERIAL_ID]: { ...defaultStandardMaterialRecord },
    },
    objects,
    rootIds: [...source.rootIds],
    assetManifest: source.assetManifest.map((entry) => ({ ...entry })),
  };
}

export function migrateDocumentV1ToV2(document: unknown): unknown {
  const validated = validateSceneDocumentV1(document);
  if (!validated.ok) {
    return { ok: false as const, errors: validated.errors };
  }
  return migrateStrictV1(validated.data);
}
