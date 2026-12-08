export { SCHEMA_VERSION, sceneDocumentSchema } from "./scene-schema.js";
export { SCHEMA_VERSION_V1, sceneDocumentSchemaV1 } from "./scene-schema-v1.js";
export { SCHEMA_VERSION_V2, sceneDocumentSchemaV2 } from "./scene-schema-v2.js";
export type {
  GroupObject,
  MeshGeometry,
  MeshObject,
  PerspectiveCamera,
  SceneDocument,
  SceneLight,
  SceneObject,
  StandardMaterial,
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
