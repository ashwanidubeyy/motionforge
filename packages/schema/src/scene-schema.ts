import { z } from "zod";
import { sceneAnimationsSchema } from "./animation-schema.js";
import {
  assetManifestEntrySchema,
  lightSchema,
  perspectiveCameraSchema,
  sceneObjectSchema,
  standardMaterialSchema,
} from "./scene-schema-v2.js";
import { hexColorSchema, isoDateTimeStringSchema } from "./primitives.js";

export const SCHEMA_VERSION = 3 as const;

export {
  SCHEMA_VERSION_V2,
  ambientLightSchema,
  assetManifestEntrySchema,
  directionalLightSchema,
  groupObjectSchema,
  lightSchema,
  meshGeometrySchema,
  meshObjectSchema,
  perspectiveCameraSchema,
  pointLightSchema,
  sceneDocumentSchemaV2,
  sceneObjectSchema,
  spotLightSchema,
  standardMaterialSchema,
} from "./scene-schema-v2.js";

export type {
  GroupObject,
  MeshGeometry,
  MeshObject,
  PerspectiveCamera,
  SceneDocumentV2,
  SceneLight,
  SceneObject,
  StandardMaterial,
} from "./scene-schema-v2.js";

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

export type { Transform } from "./primitives.js";

export const sceneDocumentSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  metadata: z.strictObject({
    id: z.string().min(1),
    name: z.string().min(1),
    createdAt: isoDateTimeStringSchema,
    updatedAt: isoDateTimeStringSchema,
  }),
  settings: z.strictObject({
    backgroundColor: hexColorSchema,
  }),
  cameras: z.record(z.string().min(1), perspectiveCameraSchema),
  activeCameraId: z.string().min(1),
  lights: z.record(z.string().min(1), lightSchema),
  materials: z.record(z.string().min(1), standardMaterialSchema),
  objects: z.record(z.string().min(1), sceneObjectSchema),
  rootIds: z.array(z.string().min(1)),
  assetManifest: z.array(assetManifestEntrySchema),
  animations: sceneAnimationsSchema,
});

export type SceneDocument = z.infer<typeof sceneDocumentSchema>;