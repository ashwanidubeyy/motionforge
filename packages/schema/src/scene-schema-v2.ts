import { z } from "zod";
import {
  finiteNumberSchema,
  hexColorSchema,
  isoDateTimeStringSchema,
  transformSchema,
  vec3Schema,
} from "./primitives.js";

export const SCHEMA_VERSION_V2 = 2 as const;

const unitIntervalSchema = finiteNumberSchema.refine(
  (value) => value >= 0 && value <= 1,
  { message: "Expected a number between 0 and 1" },
);

const positiveFiniteNumberSchema = finiteNumberSchema.refine(
  (value) => value > 0,
  { message: "Expected a positive number" },
);

const intAtLeast = (minimum: number): z.ZodNumber =>
  finiteNumberSchema.refine(
    (value) => Number.isInteger(value) && value >= minimum,
    { message: `Expected an integer >= ${String(minimum)}` },
  );

const boxGeometrySchema = z.strictObject({
  type: z.literal("box"),
  width: finiteNumberSchema,
  height: finiteNumberSchema,
  depth: finiteNumberSchema,
});

const sphereGeometrySchema = z.strictObject({
  type: z.literal("sphere"),
  radius: finiteNumberSchema,
});

const planeGeometrySchema = z.strictObject({
  type: z.literal("plane"),
  width: finiteNumberSchema,
  height: finiteNumberSchema,
});

const cylinderGeometrySchema = z.strictObject({
  type: z.literal("cylinder"),
  radiusTop: finiteNumberSchema,
  radiusBottom: finiteNumberSchema,
  height: positiveFiniteNumberSchema,
  radialSegments: intAtLeast(3),
  heightSegments: intAtLeast(1),
});

const torusGeometrySchema = z.strictObject({
  type: z.literal("torus"),
  radius: positiveFiniteNumberSchema,
  tube: positiveFiniteNumberSchema,
  radialSegments: intAtLeast(3),
  tubularSegments: intAtLeast(3),
});

const coneGeometrySchema = z.strictObject({
  type: z.literal("cone"),
  radius: positiveFiniteNumberSchema,
  height: positiveFiniteNumberSchema,
  radialSegments: intAtLeast(3),
  heightSegments: intAtLeast(1),
});

const capsuleGeometrySchema = z.strictObject({
  type: z.literal("capsule"),
  radius: positiveFiniteNumberSchema,
  length: positiveFiniteNumberSchema,
  capSegments: intAtLeast(1),
  radialSegments: intAtLeast(3),
});

const bufferGeometrySchema = z.strictObject({
  type: z.literal("buffer"),
  positions: z
    .array(finiteNumberSchema)
    .min(9)
    .refine((values) => values.length % 3 === 0, {
      message: "positions length must be a multiple of 3",
    }),
});

export const meshGeometrySchema = z.discriminatedUnion("type", [
  boxGeometrySchema,
  sphereGeometrySchema,
  planeGeometrySchema,
  cylinderGeometrySchema,
  torusGeometrySchema,
  coneGeometrySchema,
  capsuleGeometrySchema,
  bufferGeometrySchema,
]);

export type MeshGeometry = z.infer<typeof meshGeometrySchema>;

const optionalAssetIdSchema = z.string().min(1).optional();

export const standardMaterialSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.literal("standard"),
  color: hexColorSchema,
  emissive: hexColorSchema,
  emissiveIntensity: finiteNumberSchema.refine((value) => value >= 0, {
    message: "Expected emissive intensity >= 0",
  }),
  roughness: unitIntervalSchema,
  metalness: unitIntervalSchema,
  opacity: unitIntervalSchema.optional(),
  mapAssetId: optionalAssetIdSchema,
  roughnessMapAssetId: optionalAssetIdSchema,
  metalnessMapAssetId: optionalAssetIdSchema,
  normalMapAssetId: optionalAssetIdSchema,
});

export type StandardMaterial = z.infer<typeof standardMaterialSchema>;

const sceneObjectBaseSchema = {
  id: z.string().min(1),
  name: z.string().min(1),
  parentId: z.string().min(1).nullable(),
  transform: transformSchema,
  visible: z.boolean(),
  locked: z.boolean().optional(),
  pivotOffset: vec3Schema.optional(),
  collectionId: z.string().min(1).nullable().optional(),
};

export const meshObjectSchema = z.strictObject({
  ...sceneObjectBaseSchema,
  type: z.literal("mesh"),
  geometry: meshGeometrySchema,
  materialId: z.string().min(1),
});

export type MeshObject = z.infer<typeof meshObjectSchema>;

export const groupObjectSchema = z.strictObject({
  ...sceneObjectBaseSchema,
  type: z.literal("group"),
});

export type GroupObject = z.infer<typeof groupObjectSchema>;

export const sceneObjectSchema = z.discriminatedUnion("type", [
  meshObjectSchema,
  groupObjectSchema,
]);

export type SceneObject = z.infer<typeof sceneObjectSchema>;

export const perspectiveCameraSchema = z.strictObject({
  id: z.string().min(1),
  type: z.literal("perspective"),
  fov: finiteNumberSchema,
  near: finiteNumberSchema,
  far: finiteNumberSchema,
  position: vec3Schema,
  target: vec3Schema,
});

export type PerspectiveCamera = z.infer<typeof perspectiveCameraSchema>;

export const ambientLightSchema = z.strictObject({
  id: z.string().min(1),
  type: z.literal("ambient"),
  color: hexColorSchema,
  intensity: finiteNumberSchema,
});

export const directionalLightSchema = z.strictObject({
  id: z.string().min(1),
  type: z.literal("directional"),
  color: hexColorSchema,
  intensity: finiteNumberSchema,
  position: vec3Schema,
  target: vec3Schema,
});

export const pointLightSchema = z.strictObject({
  id: z.string().min(1),
  type: z.literal("point"),
  color: hexColorSchema,
  intensity: finiteNumberSchema,
  position: vec3Schema,
  distance: finiteNumberSchema.refine((value) => value >= 0, {
    message: "Expected distance >= 0",
  }),
  decay: finiteNumberSchema.refine((value) => value >= 0, {
    message: "Expected decay >= 0",
  }),
});

const halfPi = Math.PI / 2;

export const spotLightSchema = z.strictObject({
  id: z.string().min(1),
  type: z.literal("spot"),
  color: hexColorSchema,
  intensity: finiteNumberSchema,
  position: vec3Schema,
  target: vec3Schema,
  distance: finiteNumberSchema.refine((value) => value >= 0, {
    message: "Expected distance >= 0",
  }),
  decay: finiteNumberSchema.refine((value) => value >= 0, {
    message: "Expected decay >= 0",
  }),
  angle: finiteNumberSchema.refine(
    (value) => value > 0 && value <= halfPi,
    { message: "Expected 0 < angle <= π/2 radians" },
  ),
  penumbra: unitIntervalSchema,
});

export const lightSchema = z.discriminatedUnion("type", [
  ambientLightSchema,
  directionalLightSchema,
  pointLightSchema,
  spotLightSchema,
]);

export type SceneLight = z.infer<typeof lightSchema>;

export const assetManifestKindSchema = z.enum([
  "model",
  "texture",
  "image",
  "buffer",
]);

export type AssetManifestKind = z.infer<typeof assetManifestKindSchema>;

export const assetManifestEntrySchema = z.strictObject({
  id: z.string().min(1),
  uri: z.string().min(1),
  kind: assetManifestKindSchema.optional(),
});

export const sceneDocumentSchemaV2 = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION_V2),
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
});

export type SceneDocumentV2 = z.infer<typeof sceneDocumentSchemaV2>;