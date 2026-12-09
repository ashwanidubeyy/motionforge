export { canonicalJsonStringify } from "./canonical-json.js";
export type { CoreError, CoreResult } from "./results.js";
export { coreErr, coreOk, singleCoreError } from "./results.js";
export {
  SceneMigrationManager,
  type SceneMigrationStep,
} from "./scene-migration-manager.js";
export { serializeScene } from "./scene-serializer.js";
export {
  deserializeScene,
  type DeserializeSceneOptions,
} from "./scene-deserializer.js";
export { migrateDocumentV3ToV4 } from "./migrations/migrate-v3-to-v4.js";
export {
  createDefaultScene,
  createLightObject,
  createPrimitiveObject,
  defaultFactoryDeps,
  type Clock,
  type CreatePrimitiveObjectOptions,
  type FactoryDeps,
  type IdGenerator,
  type PrimitiveKind,
  type ToolbarLightKind,
} from "./scene-factory.js";
export {
  addObjectToScene,
  addPrimitiveToScene,
  type AddPrimitiveToSceneOptions,
  moveLight,
  removeObjectFromScene,
  renameObject,
  setActiveCamera,
  setCameraFov,
  setLightIntensity,
  setMaterialColor,
  setObjectTransform,
  setObjectVisible,
  setSceneBackgroundColor,
} from "./scene-document-edits.js";
export {
  deleteInteractionRule,
  deleteParticleSystem,
  setInteractionRuleEnabled,
  setMeshRigidBody,
  setSceneBloom,
  setScenePhysics,
  upsertInteractionRule,
  upsertParticleSystem,
} from "./scene-interaction-edits.js";
