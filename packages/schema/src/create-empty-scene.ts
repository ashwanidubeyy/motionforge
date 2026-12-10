import {
  DEFAULT_MATERIAL_ID,
  defaultStandardMaterialRecord,
  migratedDirectionalLightPosition,
  migratedDirectionalLightTarget,
} from "./material-defaults.js";
import { createEmptyAnimations } from "./animation-schema.js";
import { createEmptyEffects } from "./effects-schema.js";
import { createEmptyInteractions } from "./interaction-schema.js";
import { createDefaultPhysics } from "./physics-schema.js";
import { SCHEMA_VERSION, type SceneDocument } from "./scene-schema.js";
import { validateSceneDocument } from "./validate.js";

function createId(): string {
  return crypto.randomUUID();
}

export type CreateEmptySceneInput = {
  name: string;
};

export function createEmptyScene(input: CreateEmptySceneInput): SceneDocument {
  const now = new Date().toISOString();
  const sceneId = createId();
  const cameraId = createId();
  const ambientId = createId();
  const directionalId = createId();

  const document: SceneDocument = {
    schemaVersion: SCHEMA_VERSION,
    metadata: {
      id: sceneId,
      name: input.name,
      createdAt: now,
      updatedAt: now,
    },
    settings: {
      backgroundColor: "#1a1a1a",
      shadows: { enabled: true },
      toneMapping: { exposure: 1 },
    },
    cameras: {
      [cameraId]: {
        id: cameraId,
        type: "perspective",
        fov: 50,
        near: 0.1,
        far: 1000,
        position: { x: 4, y: 3, z: 6 },
        target: { x: 0, y: 0, z: 0 },
      },
    },
    activeCameraId: cameraId,
    lights: {
      [ambientId]: {
        id: ambientId,
        type: "ambient",
        color: "#ffffff",
        intensity: 0.4,
      },
      [directionalId]: {
        id: directionalId,
        type: "directional",
        color: "#ffffff",
        intensity: 1,
        position: { ...migratedDirectionalLightPosition },
        target: { ...migratedDirectionalLightTarget },
      },
    },
    materials: {
      [DEFAULT_MATERIAL_ID]: { ...defaultStandardMaterialRecord },
    },
    objects: {},
    collections: {},
    rootIds: [],
    assetManifest: [],
    animations: createEmptyAnimations(),
    interactions: createEmptyInteractions(),
    physics: createDefaultPhysics(),
    effects: createEmptyEffects(),
  };

  const checked = validateSceneDocument(document);
  if (!checked.ok) {
    throw new Error("createEmptyScene produced an invalid document");
  }

  return checked.data;
}