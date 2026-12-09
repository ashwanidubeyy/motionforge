import { z } from "zod";
import { finiteNumberSchema, hexColorSchema } from "./primitives.js";

const positiveFiniteNumberSchema = finiteNumberSchema.refine(
  (value) => value > 0,
  { message: "Expected a positive number" },
);

export const particleBurstPresetSchema = z.strictObject({
  kind: z.literal("burst"),
  count: z.number().int().min(1).max(10_000),
  lifetime: positiveFiniteNumberSchema,
  initialSpeed: finiteNumberSchema.refine((value) => value >= 0, {
    message: "Expected initialSpeed >= 0",
  }),
  color: hexColorSchema,
});

export type ParticleBurstPreset = z.infer<typeof particleBurstPresetSchema>;

export const particleBurstSystemSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  hostObjectId: z.string().min(1),
  preset: particleBurstPresetSchema,
});

export type ParticleBurstSystem = z.infer<typeof particleBurstSystemSchema>;

export const sceneEffectsSchema = z.strictObject({
  particleSystems: z.record(z.string().min(1), particleBurstSystemSchema),
});

export type SceneEffects = z.infer<typeof sceneEffectsSchema>;

export function createEmptyEffects(): SceneEffects {
  return { particleSystems: {} };
}