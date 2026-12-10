import { z } from "zod";
import { sceneAnimationsSchema } from "./animation-schema.js";
import { sceneEffectsSchema } from "./effects-schema.js";
import { sceneInteractionsSchema } from "./interaction-schema.js";
import { rigidBodySpecSchema, scenePhysicsSchema } from "./physics-schema.js";
import {
  assetManifestEntrySchema,
  lightSchema,
  meshGeometrySchema,
  perspectiveCameraSchema,
  standardMaterialSchema,
} from "./scene-schema-v2.js";
import { sceneSettingsV4Schema } from "./scene-settings-v4.js";
import {
  isoDateTimeStringSchema,
  transformSchema,
  vec3Schema,
} from "./primitives.js";

export const SCHEMA_VERSION = 4 as const;

export {
  SCHEMA_VERSION_V2,
  ambientLightSchema,
  assetManifestEntrySchema,
  assetManifestKindSchema,
  directionalLightSchema,
  lightSchema,
  meshGeometrySchema,
  perspectiveCameraSchema,
  pointLightSchema,
  sceneDocumentSchemaV2,
  spotLightSchema,
  standardMaterialSchema,
} from "./scene-schema-v2.js";

export { SCHEMA_VERSION_V3, sceneDocumentSchemaV3 } from "./scene-schema-v3.js";
export type { SceneDocumentV3 } from "./scene-schema-v3.js";

export {
  animationClipSchema,
  animationKeyframeSchema,
  animationTrackSchema,
  clipLoopModeSchema,
  createEmptyAnimations,
  easingKindSchema,
  sceneAnimationsSchema,
  transformTrackPropertySchema,
} from "./animation-schema.js";

export type {
  AnimationClip,
  AnimationKeyframe,
  AnimationTrack,
  ClipLoopMode,
  EasingKind,
  SceneAnimations,
  TransformTrackProperty,
} from "./animation-schema.js";

export {
  INTERACTION_ACTION_KINDS,
  INTERACTION_TRIGGER_KINDS,
  SCROLL_MAP_SOURCES,
} from "./interactions-registry.js";

export type {
  InteractionActionKind,
  InteractionTriggerKind,
  ScrollMapSource,
} from "./interactions-registry.js";

export {
  clipTimeLinearMapSchema,
  createEmptyInteractions,
  interactionActionSchema,
  interactionRuleSchema,
  interactionTriggerSchema,
  sceneInteractionsSchema,
} from "./interaction-schema.js";

export type {
  ClipTimeLinearMap,
  InteractionAction,
  InteractionRule,
  InteractionTrigger,
  SceneInteractions,
} from "./interaction-schema.js";

export {
  colliderKindSchema,
  createDefaultPhysics,
  rigidBodySpecSchema,
  rigidBodyTypeSchema,
  scenePhysicsSchema,
} from "./physics-schema.js";

export type {
  ColliderKind,
  RigidBodySpec,
  RigidBodyType,
  ScenePhysics,
} from "./physics-schema.js";

export {
  createEmptyEffects,
  particleBurstPresetSchema,
  particleBurstSystemSchema,
  sceneEffectsSchema,
} from "./effects-schema.js";

export type {
  ParticleBurstPreset,
  ParticleBurstSystem,
  SceneEffects,
} from "./effects-schema.js";

export {
  bloomSettingsSchema,
  environmentSettingsSchema,
  postProcessingSettingsSchema,
  sceneSettingsV4Schema,
  shadowSettingsSchema,
  toneMappingSettingsSchema,
} from "./scene-settings-v4.js";

export type {
  BloomSettings,
  EnvironmentSettings,
  PostProcessingSettings,
  SceneSettingsV4,
  ShadowSettings,
  ToneMappingSettings,
} from "./scene-settings-v4.js";

export type { Transform } from "./primitives.js";

export type {
  MeshGeometry,
  PerspectiveCamera,
  SceneLight,
  StandardMaterial,
} from "./scene-schema-v2.js";

const sceneObjectBaseFields = {
  id: z.string().min(1),
  name: z.string().min(1),
  parentId: z.string().min(1).nullable(),
  transform: transformSchema,
  visible: z.boolean(),
  locked: z.boolean().optional(),
  pivotOffset: vec3Schema.optional(),
  collectionId: z.string().min(1).nullable().optional(),
};

export const sceneCollectionSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
});

export type SceneCollection = z.infer<typeof sceneCollectionSchema>;

export const meshObjectSchema = z.strictObject({
  ...sceneObjectBaseFields,
  type: z.literal("mesh"),
  geometry: meshGeometrySchema,
  materialId: z.string().min(1),
  rigidBody: rigidBodySpecSchema.optional(),
});

export type MeshObject = z.infer<typeof meshObjectSchema>;

export const groupObjectSchema = z.strictObject({
  ...sceneObjectBaseFields,
  type: z.literal("group"),
});

export type GroupObject = z.infer<typeof groupObjectSchema>;

export const modelMaterialOverrideSchema = z.strictObject({
  meshName: z.string().min(1),
  materialId: z.string().min(1),
});

export type ModelMaterialOverride = z.infer<typeof modelMaterialOverrideSchema>;

export const modelObjectSchema = z.strictObject({
  ...sceneObjectBaseFields,
  type: z.literal("model"),
  assetId: z.string().min(1),
  materialId: z.string().min(1).optional(),
  materialOverrides: z.array(modelMaterialOverrideSchema).optional(),
  rigidBody: rigidBodySpecSchema.optional(),
});

export type ModelObject = z.infer<typeof modelObjectSchema>;

export const sceneObjectSchema = z.discriminatedUnion("type", [
  meshObjectSchema,
  groupObjectSchema,
  modelObjectSchema,
]);

export type SceneObject = z.infer<typeof sceneObjectSchema>;

export const sceneDocumentSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  metadata: z.strictObject({
    id: z.string().min(1),
    name: z.string().min(1),
    createdAt: isoDateTimeStringSchema,
    updatedAt: isoDateTimeStringSchema,
  }),
  settings: sceneSettingsV4Schema,
  cameras: z.record(z.string().min(1), perspectiveCameraSchema),
  activeCameraId: z.string().min(1),
  lights: z.record(z.string().min(1), lightSchema),
  materials: z.record(z.string().min(1), standardMaterialSchema),
  objects: z.record(z.string().min(1), sceneObjectSchema),
  collections: z.record(z.string().min(1), sceneCollectionSchema).default({}),
  rootIds: z.array(z.string().min(1)),
  assetManifest: z.array(assetManifestEntrySchema),
  animations: sceneAnimationsSchema,
  interactions: sceneInteractionsSchema,
  physics: scenePhysicsSchema,
  effects: sceneEffectsSchema,
});

export type SceneDocument = z.infer<typeof sceneDocumentSchema>;