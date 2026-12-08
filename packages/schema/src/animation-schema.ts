import { z } from "zod";
import {
  finiteNumberSchema,
  rotationSchema,
  scaleSchema,
  vec3Schema,
} from "./primitives.js";

const nonNegativeFiniteSchema = finiteNumberSchema.refine(
  (value) => value >= 0,
  { message: "Expected a number >= 0" },
);

const positiveFiniteSchema = finiteNumberSchema.refine((value) => value > 0, {
  message: "Expected a positive number",
});

export const easingKindSchema = z.enum([
  "linear",
  "easeInQuad",
  "easeOutQuad",
  "easeInOutQuad",
  "easeInCubic",
  "easeOutCubic",
  "easeInOutCubic",
  "hold",
]);

export type EasingKind = z.infer<typeof easingKindSchema>;

export const transformTrackPropertySchema = z.enum([
  "position",
  "rotation",
  "scale",
]);

export type TransformTrackProperty = z.infer<typeof transformTrackPropertySchema>;

export const clipLoopModeSchema = z.enum(["none", "repeat"]);

export type ClipLoopMode = z.infer<typeof clipLoopModeSchema>;

const keyframeValueSchema = z.union([
  vec3Schema,
  rotationSchema,
  scaleSchema,
]);

export type KeyframeVec3Value = z.infer<typeof vec3Schema>;

export const animationKeyframeSchema = z.strictObject({
  id: z.string().min(1),
  time: nonNegativeFiniteSchema,
  value: keyframeValueSchema,
  easing: easingKindSchema,
});

export type AnimationKeyframe = z.infer<typeof animationKeyframeSchema>;

export const animationTrackSchema = z.strictObject({
  id: z.string().min(1),
  targetId: z.string().min(1),
  property: transformTrackPropertySchema,
  keyframes: z.array(animationKeyframeSchema),
});

export type AnimationTrack = z.infer<typeof animationTrackSchema>;

export const animationClipSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  duration: positiveFiniteSchema,
  loop: clipLoopModeSchema,
  tracks: z.record(z.string().min(1), animationTrackSchema),
});

export type AnimationClip = z.infer<typeof animationClipSchema>;

export const sceneAnimationsSchema = z.strictObject({
  clips: z.record(z.string().min(1), animationClipSchema),
  clipOrder: z.array(z.string().min(1)),
});

export type SceneAnimations = z.infer<typeof sceneAnimationsSchema>;

export function createEmptyAnimations(): SceneAnimations {
  return { clips: {}, clipOrder: [] };
}