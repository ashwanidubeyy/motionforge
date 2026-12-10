import { z } from "zod";
import { finiteNumberSchema, hexColorSchema } from "./primitives.js";

export const bloomSettingsSchema = z.strictObject({
  enabled: z.boolean(),
  strength: finiteNumberSchema.refine((value) => value >= 0, {
    message: "Expected bloom strength >= 0",
  }),
  threshold: finiteNumberSchema.refine((value) => value >= 0, {
    message: "Expected bloom threshold >= 0",
  }),
  radius: finiteNumberSchema.refine((value) => value >= 0, {
    message: "Expected bloom radius >= 0",
  }),
});

export type BloomSettings = z.infer<typeof bloomSettingsSchema>;

export const postProcessingSettingsSchema = z.strictObject({
  bloom: bloomSettingsSchema.optional(),
});

export type PostProcessingSettings = z.infer<
  typeof postProcessingSettingsSchema
>;

export const environmentSettingsSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("none") }),
  z.strictObject({
    kind: z.literal("equirect"),
    mapAssetId: z.string().min(1),
  }),
]);

export type EnvironmentSettings = z.infer<typeof environmentSettingsSchema>;

export const shadowSettingsSchema = z.strictObject({
  enabled: z.boolean(),
});

export type ShadowSettings = z.infer<typeof shadowSettingsSchema>;

export const toneMappingSettingsSchema = z.strictObject({
  exposure: finiteNumberSchema.refine((value) => value > 0 && value <= 4, {
    message: "Expected 0 < exposure <= 4",
  }),
});

export type ToneMappingSettings = z.infer<typeof toneMappingSettingsSchema>;

export const sceneSettingsV4Schema = z.strictObject({
  backgroundColor: hexColorSchema,
  postProcessing: postProcessingSettingsSchema.optional(),
  environment: environmentSettingsSchema.optional(),
  shadows: shadowSettingsSchema.optional(),
  toneMapping: toneMappingSettingsSchema.optional(),
});

export type SceneSettingsV4 = z.infer<typeof sceneSettingsV4Schema>;