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

export const SCHEMA_VERSION_V3 = 3 as const;

export const sceneDocumentSchemaV3 = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION_V3),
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

export type SceneDocumentV3 = z.infer<typeof sceneDocumentSchemaV3>;