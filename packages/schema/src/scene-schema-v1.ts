import { z } from "zod";
import {
  finiteNumberSchema,
  hexColorSchema,
  isoDateTimeStringSchema,
  transformSchema,
  vec3Schema,
} from "./primitives.js";

export const SCHEMA_VERSION_V1 = 1 as const;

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

export const meshGeometrySchemaV1 = z.discriminatedUnion("type", [
  boxGeometrySchema,
  sphereGeometrySchema,
  planeGeometrySchema,
]);

export type MeshGeometryV1 = z.infer<typeof meshGeometrySchemaV1>;

export const meshObjectSchemaV1 = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  parentId: z.string().min(1).nullable(),
  type: z.literal("mesh"),
  geometry: meshGeometrySchemaV1,
  transform: transformSchema,
  visible: z.boolean(),
});

export type MeshObjectV1 = z.infer<typeof meshObjectSchemaV1>;

export const perspectiveCameraSchemaV1 = z.strictObject({
  id: z.string().min(1),
  type: z.literal("perspective"),
  fov: finiteNumberSchema,
  near: finiteNumberSchema,
  far: finiteNumberSchema,
  position: vec3Schema,
  target: vec3Schema,
});

export const ambientLightSchemaV1 = z.strictObject({
  id: z.string().min(1),
  type: z.literal("ambient"),
  color: hexColorSchema,
  intensity: finiteNumberSchema,
});

export const directionalLightSchemaV1 = z.strictObject({
  id: z.string().min(1),
  type: z.literal("directional"),
  color: hexColorSchema,
  intensity: finiteNumberSchema,
});

export const lightSchemaV1 = z.discriminatedUnion("type", [
  ambientLightSchemaV1,
  directionalLightSchemaV1,
]);

export type SceneLightV1 = z.infer<typeof lightSchemaV1>;

export const assetManifestEntrySchemaV1 = z.strictObject({
  id: z.string().min(1),
  uri: z.string().min(1),
});

export const sceneDocumentSchemaV1 = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION_V1),
  metadata: z.strictObject({
    id: z.string().min(1),
    name: z.string().min(1),
    createdAt: isoDateTimeStringSchema,
    updatedAt: isoDateTimeStringSchema,
  }),
  settings: z.strictObject({
    backgroundColor: hexColorSchema,
  }),
  cameras: z.record(z.string().min(1), perspectiveCameraSchemaV1),
  activeCameraId: z.string().min(1),
  lights: z.record(z.string().min(1), lightSchemaV1),
  objects: z.record(z.string().min(1), meshObjectSchemaV1),
  rootIds: z.array(z.string().min(1)),
  assetManifest: z.array(assetManifestEntrySchemaV1),
});

export type SceneDocumentV1 = z.infer<typeof sceneDocumentSchemaV1>;