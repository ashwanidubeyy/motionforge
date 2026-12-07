import { z } from "zod";
import {
  finiteNumberSchema,
  hexColorSchema,
  isoDateTimeStringSchema,
  transformSchema,
  vec3Schema,
} from "./primitives.js";

export const SCHEMA_VERSION = 1 as const;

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

export const meshGeometrySchema = z.discriminatedUnion("type", [
  boxGeometrySchema,
  sphereGeometrySchema,
  planeGeometrySchema,
]);

export type MeshGeometry = z.infer<typeof meshGeometrySchema>;

export const meshObjectSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  parentId: z.string().min(1).nullable(),
  type: z.literal("mesh"),
  geometry: meshGeometrySchema,
  transform: transformSchema,
  visible: z.boolean(),
});

export type MeshObject = z.infer<typeof meshObjectSchema>;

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
});

export const lightSchema = z.discriminatedUnion("type", [
  ambientLightSchema,
  directionalLightSchema,
]);

export type SceneLight = z.infer<typeof lightSchema>;

export const assetManifestEntrySchema = z.strictObject({
  id: z.string().min(1),
  uri: z.string().min(1),
});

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
  objects: z.record(z.string().min(1), meshObjectSchema),
  rootIds: z.array(z.string().min(1)),
  assetManifest: z.array(assetManifestEntrySchema),
});

export type SceneDocument = z.infer<typeof sceneDocumentSchema>;