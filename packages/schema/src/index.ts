export { SCHEMA_VERSION, sceneDocumentSchema } from "./scene-schema.js";
export {
  SCHEMA_VERSION_V1,
  sceneDocumentSchemaV1,
} from "./scene-schema-v1.js";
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
export type {
  Rotation3,
  Scale3,
  Transform,
  Vec3,
} from "./primitives.js";
export {
  DEFAULT_MATERIAL_ID,
  defaultStandardMaterialRecord,
  migratedCylinderHeightSegments,
  migratedDirectionalLightPosition,
  migratedDirectionalLightTarget,
  migratedPointLightDecay,
  migratedPointLightDistance,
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