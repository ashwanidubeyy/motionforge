import {
  DEFAULT_MATERIAL_ID,
  defaultStandardMaterialRecord,
  migratedDirectionalLightPosition,
  migratedDirectionalLightTarget,
  validateSceneDocumentV1,
  type SceneDocumentV1,
  type SceneDocumentV2,
  type SceneLight,
} from "@motionforge/schema";

function migrateLightsStrict(
  lights: SceneDocumentV1["lights"],
): SceneDocumentV2["lights"] {
  const next: SceneDocumentV2["lights"] = {};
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

function migrateStrictV1(source: SceneDocumentV1): SceneDocumentV2 {
  const objects: SceneDocumentV2["objects"] = {};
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
