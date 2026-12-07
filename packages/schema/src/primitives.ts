import { z } from "zod";

export const finiteNumberSchema = z.number().refine(Number.isFinite, {
  message: "Expected a finite number",
});

export const nonZeroFiniteNumberSchema = finiteNumberSchema.refine(
  (value) => value !== 0,
  { message: "Expected a non-zero number" },
);

export const hexColorSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Expected a #RRGGBB hex color");

export const isoDateTimeStringSchema = z.string().refine(
  (value) => !Number.isNaN(Date.parse(value)),
  { message: "Expected an ISO 8601 date-time string" },
);

export const vec3Schema = z.strictObject({
  x: finiteNumberSchema,
  y: finiteNumberSchema,
  z: finiteNumberSchema,
});

export type Vec3 = z.infer<typeof vec3Schema>;

export const scaleSchema = z.strictObject({
  x: nonZeroFiniteNumberSchema,
  y: nonZeroFiniteNumberSchema,
  z: nonZeroFiniteNumberSchema,
});

export type Scale3 = z.infer<typeof scaleSchema>;

/**
 * Rotation in radians, applied as intrinsic Euler angles in XYZ order
 * (rotate around X, then Y, then Z — same convention as Three.js Euler 'XYZ').
 */
export const rotationSchema = z.strictObject({
  x: finiteNumberSchema,
  y: finiteNumberSchema,
  z: finiteNumberSchema,
});

export type Rotation3 = z.infer<typeof rotationSchema>;

export const transformSchema = z.strictObject({
  position: vec3Schema,
  rotation: rotationSchema,
  scale: scaleSchema,
});

export type Transform = z.infer<typeof transformSchema>;