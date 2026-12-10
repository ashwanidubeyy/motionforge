export { SCHEMA_VERSION, sceneDocumentSchema } from "./scene-schema.js";
export { SCHEMA_VERSION_V1, sceneDocumentSchemaV1 } from "./scene-schema-v1.js";
export { SCHEMA_VERSION_V2, sceneDocumentSchemaV2 } from "./scene-schema-v2.js";
export { SCHEMA_VERSION_V3, sceneDocumentSchemaV3 } from "./scene-schema-v3.js";
export type { SceneDocumentV3 } from "./scene-schema-v3.js";
export type {
  GroupObject,
  MeshGeometry,
  MeshObject,
  ModelMaterialOverride,
  ModelObject,
  PerspectiveCamera,
  SceneCollection,
  SceneDocument,
  SceneLight,
  SceneObject,
  StandardMaterial,
} from "./scene-schema.js";
export type { AssetManifestKind } from "./scene-schema-v2.js";
export {
  findAssetManifestEntry,
  inferAssetKindFromUri,
  isModelAssetUri,
  portableTextureAssetUri,
  resolveAssetManifestUri,
  type AssetManifestEntry,
} from "./asset-manifest.js";
export {
  MATERIAL_TEXTURE_MAP_ASSET_FIELDS,
  type MaterialTextureMapAssetField,
} from "./material-texture-maps.js";
export {
  INTERACTION_ACTION_KINDS,
  INTERACTION_TRIGGER_KINDS,
  SCROLL_MAP_SOURCES,
  clipTimeLinearMapSchema,
  colliderKindSchema,
  createDefaultPhysics,
  createEmptyEffects,
  createEmptyInteractions,
  interactionActionSchema,
  interactionRuleSchema,
  interactionTriggerSchema,
  rigidBodyTypeSchema,
  sceneEffectsSchema,
  sceneInteractionsSchema,
  scenePhysicsSchema,
  bloomSettingsSchema,
  environmentSettingsSchema,
  postProcessingSettingsSchema,
  shadowSettingsSchema,
  toneMappingSettingsSchema,
} from "./scene-schema.js";
export type {
  BloomSettings,
  ClipTimeLinearMap,
  ColliderKind,
  EnvironmentSettings,
  InteractionAction,
  InteractionActionKind,
  InteractionRule,
  InteractionTrigger,
  InteractionTriggerKind,
  ParticleBurstSystem,
  PostProcessingSettings,
  RigidBodySpec,
  RigidBodyType,
  SceneEffects,
  SceneInteractions,
  ScenePhysics,
  SceneSettingsV4,
  ShadowSettings,
  ScrollMapSource,
  ToneMappingSettings,
} from "./scene-schema.js";
export type { MeshObjectV1, SceneDocumentV1 } from "./scene-schema-v1.js";
export type { SceneDocumentV2 } from "./scene-schema-v2.js";
export {
  createEmptyAnimations,
  easingKindSchema,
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
export type { Rotation3, Scale3, Transform, Vec3 } from "./primitives.js";
export {
  DEFAULT_MATERIAL_ID,
  defaultStandardMaterialRecord,
  migratedDirectionalLightPosition,
  migratedDirectionalLightTarget,
} from "./material-defaults.js";
export {
  createEmptyScene,
  type CreateEmptySceneInput,
} from "./create-empty-scene.js";
export {
  validateSceneDocument,
  type SceneValidationError,
  type SceneValidationResult,
} from "./validate.js";
export {
  validateSceneDocumentV1,
  type SceneValidationResultV1,
} from "./validate-v1.js";
export {
  validateSceneDocumentV2,
  type SceneValidationResultV2,
} from "./validate-v2.js";
export {
  validateSceneDocumentV3,
  type SceneValidationResultV3,
} from "./validate-v3.js";
