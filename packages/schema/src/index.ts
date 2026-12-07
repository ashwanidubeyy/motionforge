export { SCHEMA_VERSION, sceneDocumentSchema } from "./scene-schema.js";
export type {
  MeshGeometry,
  MeshObject,
  PerspectiveCamera,
  SceneDocument,
  SceneLight,
} from "./scene-schema.js";
export type {
  Rotation3,
  Scale3,
  Transform,
  Vec3,
} from "./primitives.js";
export {
  createEmptyScene,
  type CreateEmptySceneInput,
} from "./create-empty-scene.js";
export {
  validateSceneDocument,
  type SceneValidationError,
  type SceneValidationResult,
} from "./validate.js";