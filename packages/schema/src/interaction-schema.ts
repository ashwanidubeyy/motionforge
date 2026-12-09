import { z } from "zod";
import { finiteNumberSchema } from "./primitives.js";
import {
  INTERACTION_TRIGGER_KINDS,
  SCROLL_MAP_SOURCES,
} from "./interactions-registry.js";

const unitIntervalSchema = finiteNumberSchema.refine(
  (value) => value >= 0 && value <= 1,
  { message: "Expected a number between 0 and 1" },
);

export const interactionTriggerKindSchema = z.enum(INTERACTION_TRIGGER_KINDS);

export const clipTimeLinearMapSchema = z.strictObject({
  kind: z.literal("linearMap"),
  scrollSource: z.enum(SCROLL_MAP_SOURCES),
  from: unitIntervalSchema,
  to: unitIntervalSchema,
  clipStart: finiteNumberSchema.refine((value) => value >= 0, {
    message: "Expected clipStart >= 0",
  }),
  clipEnd: finiteNumberSchema.refine((value) => value >= 0, {
    message: "Expected clipEnd >= 0",
  }),
});

export type ClipTimeLinearMap = z.infer<typeof clipTimeLinearMapSchema>;

export const interactionActionSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("playClip"),
    clipId: z.string().min(1),
  }),
  z.strictObject({
    kind: z.literal("pauseClip"),
    clipId: z.string().min(1),
  }),
  z.strictObject({
    kind: z.literal("stopClip"),
    clipId: z.string().min(1),
  }),
  z.strictObject({
    kind: z.literal("toggleClip"),
    clipId: z.string().min(1),
  }),
  z.strictObject({
    kind: z.literal("setObjectVisible"),
    objectId: z.string().min(1),
    visible: z.boolean(),
  }),
  z.strictObject({
    kind: z.literal("setActiveCamera"),
    cameraId: z.string().min(1),
  }),
  z.strictObject({
    kind: z.literal("setClipTime"),
    clipId: z.string().min(1),
    timeExpression: clipTimeLinearMapSchema,
  }),
  z.strictObject({
    kind: z.literal("triggerParticleBurst"),
    systemId: z.string().min(1),
  }),
]);

export type InteractionAction = z.infer<typeof interactionActionSchema>;

export const interactionTriggerSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("sceneLoad") }),
  z.strictObject({ kind: z.literal("scrollProgress") }),
  z.strictObject({
    kind: z.literal("pointerEnter"),
    targetObjectId: z.string().min(1),
  }),
  z.strictObject({
    kind: z.literal("pointerLeave"),
    targetObjectId: z.string().min(1),
  }),
  z.strictObject({
    kind: z.literal("click"),
    targetObjectId: z.string().min(1),
  }),
  z.strictObject({
    kind: z.literal("pointerDown"),
    targetObjectId: z.string().min(1),
  }),
  z.strictObject({
    kind: z.literal("pointerUp"),
    targetObjectId: z.string().min(1),
  }),
]);

export type InteractionTrigger = z.infer<typeof interactionTriggerSchema>;

export const interactionRuleSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  enabled: z.boolean(),
  trigger: interactionTriggerSchema,
  actions: z.array(interactionActionSchema).min(1),
});

export type InteractionRule = z.infer<typeof interactionRuleSchema>;

export const sceneInteractionsSchema = z.strictObject({
  rules: z.record(z.string().min(1), interactionRuleSchema),
  ruleOrder: z.array(z.string().min(1)),
});

export type SceneInteractions = z.infer<typeof sceneInteractionsSchema>;

export function createEmptyInteractions(): SceneInteractions {
  return { rules: {}, ruleOrder: [] };
}