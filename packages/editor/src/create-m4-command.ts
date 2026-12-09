import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import type {
  BloomSettings,
  InteractionRule,
  ParticleBurstSystem,
  RigidBodySpec,
  SceneDocument,
  ScenePhysics,
} from "@motionforge/schema";
import type { CommandDraft } from "./command-types.js";

function fail(path: string, message: string): CoreResult<CommandDraft> {
  return coreErr([{ path, message }]);
}

function stamp(
  document: SceneDocument,
): { before: string; after: string } {
  const before = document.metadata.updatedAt;
  const after = new Date().toISOString();
  return { before, after };
}

export function createAddInteractionCommand(
  document: SceneDocument,
  rule: InteractionRule,
): CoreResult<CommandDraft> {
  if (rule.id in document.interactions.rules) {
    return fail(
      `interactions.rules.${rule.id}`,
      "Rule id already exists",
    );
  }
  const updatedAt = stamp(document);
  return coreOk({
    type: "addInteraction",
    rule,
    ruleOrderBefore: [...document.interactions.ruleOrder],
    ruleOrderAfter: [...document.interactions.ruleOrder, rule.id],
    updatedAt,
  });
}

export function createUpdateInteractionCommand(
  document: SceneDocument,
  rule: InteractionRule,
): CoreResult<CommandDraft> {
  const before = document.interactions.rules[rule.id];
  if (before === undefined) {
    return fail(`interactions.rules.${rule.id}`, "Unknown rule id");
  }
  return coreOk({
    type: "updateInteraction",
    ruleId: rule.id,
    before: structuredClone(before),
    after: rule,
    updatedAt: stamp(document),
  });
}

export function createDeleteInteractionCommand(
  document: SceneDocument,
  ruleId: string,
): CoreResult<CommandDraft> {
  const rule = document.interactions.rules[ruleId];
  if (rule === undefined) {
    return fail(`interactions.rules.${ruleId}`, "Unknown rule id");
  }
  return coreOk({
    type: "deleteInteraction",
    rule: structuredClone(rule),
    ruleOrderBefore: [...document.interactions.ruleOrder],
    ruleOrderAfter: document.interactions.ruleOrder.filter((id) => id !== ruleId),
    updatedAt: stamp(document),
  });
}

export function createSetInteractionEnabledCommand(
  document: SceneDocument,
  ruleId: string,
  enabled: boolean,
): CoreResult<CommandDraft> {
  const rule = document.interactions.rules[ruleId];
  if (rule === undefined) {
    return fail(`interactions.rules.${ruleId}`, "Unknown rule id");
  }
  return coreOk({
    type: "setInteractionEnabled",
    ruleId,
    before: rule.enabled,
    after: enabled,
    updatedAt: stamp(document),
  });
}

export function createSetRigidBodyCommand(
  document: SceneDocument,
  objectId: string,
  rigidBody: RigidBodySpec | null,
): CoreResult<CommandDraft> {
  const object = document.objects[objectId];
  if (object === undefined) {
    return fail(`objects.${objectId}`, "Unknown object");
  }
  if (object.type !== "mesh") {
    return fail(`objects.${objectId}`, "Rigid body applies to meshes only");
  }
  return coreOk({
    type: "setRigidBody",
    objectId,
    before: object.rigidBody === undefined ? null : structuredClone(object.rigidBody),
    after: rigidBody === null ? null : structuredClone(rigidBody),
    updatedAt: stamp(document),
  });
}

export function createSetPhysicsCommand(
  document: SceneDocument,
  physics: ScenePhysics,
): CoreResult<CommandDraft> {
  return coreOk({
    type: "setPhysics",
    before: structuredClone(document.physics),
    after: structuredClone(physics),
    updatedAt: stamp(document),
  });
}

export function createUpsertParticleSystemCommand(
  document: SceneDocument,
  system: ParticleBurstSystem,
): CoreResult<CommandDraft> {
  const before = document.effects.particleSystems[system.id] ?? null;
  return coreOk({
    type: "upsertParticleSystem",
    before: before === null ? null : structuredClone(before),
    after: structuredClone(system),
    updatedAt: stamp(document),
  });
}

export function createDeleteParticleSystemCommand(
  document: SceneDocument,
  systemId: string,
): CoreResult<CommandDraft> {
  const system = document.effects.particleSystems[systemId];
  if (system === undefined) {
    return fail(
      `effects.particleSystems.${systemId}`,
      "Unknown particle system",
    );
  }
  return coreOk({
    type: "deleteParticleSystem",
    system: structuredClone(system),
    updatedAt: stamp(document),
  });
}

export function createSetBloomCommand(
  document: SceneDocument,
  bloom: BloomSettings | null,
): CoreResult<CommandDraft> {
  const before = document.settings.postProcessing?.bloom ?? null;
  return coreOk({
    type: "setBloom",
    before: before === null ? null : structuredClone(before),
    after: bloom === null ? null : structuredClone(bloom),
    updatedAt: stamp(document),
  });
}