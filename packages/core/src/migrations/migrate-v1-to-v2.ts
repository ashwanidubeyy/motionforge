import {
  DEFAULT_MATERIAL_ID,
  defaultStandardMaterialRecord,
  migratedCylinderHeightSegments,
  migratedDirectionalLightPosition,
  migratedDirectionalLightTarget,
  migratedPointLightDecay,
  migratedPointLightDistance,
  validateSceneDocument,
  validateSceneDocumentV1,
  type SceneDocument,
  type SceneDocumentV1,
  type SceneLight,
} from "@motionforge/schema";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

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
    if (light.type === "directional") {
      const migrated: Extract<SceneLight, { type: "directional" }> = {
        ...light,
        position: { ...migratedDirectionalLightPosition },
        target: { ...migratedDirectionalLightTarget },
      };
      next[lightId] = migrated;
    }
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

function readVec3(
  value: unknown,
  fallback: { x: number; y: number; z: number },
): { x: number; y: number; z: number } {
  if (!isRecord(value)) {
    return { ...fallback };
  }
  const x = value.x;
  const y = value.y;
  const z = value.z;
  if (
    typeof x !== "number" ||
    typeof y !== "number" ||
    typeof z !== "number" ||
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(z)
  ) {
    return { ...fallback };
  }
  return { x, y, z };
}

function migrateMeshGeometryLoose(
  geometry: Record<string, unknown>,
): Record<string, unknown> {
  if (geometry.type !== "cylinder") {
    return geometry;
  }
  if (typeof geometry.heightSegments === "number") {
    return geometry;
  }
  return {
    ...geometry,
    heightSegments: migratedCylinderHeightSegments,
  };
}

function migrateLightLoose(
  light: Record<string, unknown>,
): Record<string, unknown> | null {
  const type = light.type;
  if (type === "ambient") {
    return light;
  }
  if (type === "directional") {
    return {
      ...light,
      position: readVec3(light.position, migratedDirectionalLightPosition),
      target: readVec3(light.target, migratedDirectionalLightTarget),
    };
  }
  if (type === "point") {
    return {
      ...light,
      position: readVec3(light.position, { x: 0, y: 0, z: 0 }),
      distance:
        typeof light.distance === "number" && Number.isFinite(light.distance)
          ? light.distance
          : migratedPointLightDistance,
      decay:
        typeof light.decay === "number" && Number.isFinite(light.decay)
          ? light.decay
          : migratedPointLightDecay,
    };
  }
  if (type === "spot") {
    const halfPi = Math.PI / 2;
    const angle =
      typeof light.angle === "number" && Number.isFinite(light.angle)
        ? light.angle
        : halfPi / 3;
    const penumbra =
      typeof light.penumbra === "number" && Number.isFinite(light.penumbra)
        ? light.penumbra
        : 0;
    return {
      ...light,
      position: readVec3(light.position, { x: 0, y: 0, z: 0 }),
      target: readVec3(light.target, migratedDirectionalLightTarget),
      distance:
        typeof light.distance === "number" && Number.isFinite(light.distance)
          ? light.distance
          : migratedPointLightDistance,
      decay:
        typeof light.decay === "number" && Number.isFinite(light.decay)
          ? light.decay
          : migratedPointLightDecay,
      angle,
      penumbra,
    };
  }
  return null;
}

function migrateLooseV1Export(document: unknown): SceneDocument | null {
  if (!isRecord(document) || document.schemaVersion !== 1) {
    return null;
  }

  const next: Record<string, unknown> = {
    ...document,
    schemaVersion: 2,
  };

  if (!isRecord(document.objects) || !isRecord(document.lights)) {
    return null;
  }

  const objects: Record<string, unknown> = {};
  for (const objectId of Object.keys(document.objects)) {
    const entry = document.objects[objectId];
    if (!isRecord(entry)) {
      return null;
    }
    if (entry.type === "group") {
      objects[objectId] = entry;
      continue;
    }
    if (entry.type !== "mesh" || !isRecord(entry.geometry)) {
      return null;
    }
    objects[objectId] = {
      ...entry,
      materialId:
        typeof entry.materialId === "string"
          ? entry.materialId
          : DEFAULT_MATERIAL_ID,
      geometry: migrateMeshGeometryLoose(entry.geometry),
    };
  }
  next.objects = objects;

  const lights: Record<string, unknown> = {};
  for (const lightId of Object.keys(document.lights)) {
    const entry = document.lights[lightId];
    if (!isRecord(entry)) {
      return null;
    }
    const migrated = migrateLightLoose(entry);
    if (migrated === null) {
      return null;
    }
    lights[lightId] = migrated;
  }
  next.lights = lights;

  if (!isRecord(document.materials)) {
    next.materials = {
      [DEFAULT_MATERIAL_ID]: { ...defaultStandardMaterialRecord },
    };
  }

  const validated = validateSceneDocument(next);
  if (!validated.ok) {
    return null;
  }
  return validated.data;
}

export function migrateDocumentV1ToV2(document: unknown): unknown {
  const validated = validateSceneDocumentV1(document);
  if (validated.ok) {
    return migrateStrictV1(validated.data);
  }
  const loose = migrateLooseV1Export(document);
  if (loose !== null) {
    return loose;
  }
  return document;
}
