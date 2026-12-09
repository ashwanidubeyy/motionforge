import { z } from "zod";
import { vec3Schema } from "./primitives.js";

export const rigidBodyTypeSchema = z.enum(["fixed", "dynamic", "kinematic"]);

export type RigidBodyType = z.infer<typeof rigidBodyTypeSchema>;

export const colliderKindSchema = z.enum(["box", "sphere", "mesh"]);

export type ColliderKind = z.infer<typeof colliderKindSchema>;

export const rigidBodySpecSchema = z.strictObject({
  type: rigidBodyTypeSchema,
  collider: colliderKindSchema,
});

export type RigidBodySpec = z.infer<typeof rigidBodySpecSchema>;

export const scenePhysicsSchema = z.strictObject({
  enabled: z.boolean(),
  gravity: vec3Schema,
});

export type ScenePhysics = z.infer<typeof scenePhysicsSchema>;

export function createDefaultPhysics(): ScenePhysics {
  return {
    enabled: false,
    gravity: { x: 0, y: -9.81, z: 0 },
  };
}