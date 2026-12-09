import {
  validateSceneDocument,
  type BloomSettings,
  type InteractionRule,
  type ParticleBurstSystem,
  type RigidBodySpec,
  type SceneDocument,
  type ScenePhysics,
} from "@motionforge/schema";
import { coreErr, coreOk, type CoreResult } from "./results.js";

function cloneDocument(document: SceneDocument): SceneDocument {
  return structuredClone(document);
}

function touch(document: SceneDocument): SceneDocument {
  return {
    ...document,
    metadata: {
      ...document.metadata,
      updatedAt: new Date().toISOString(),
    },
  };
}

function commit(document: SceneDocument): CoreResult<SceneDocument> {
  const validated = validateSceneDocument(document);
  if (!validated.ok) {
    return coreErr(
      validated.errors.map((issue) => ({
        path: issue.path,
        message: issue.message,
      })),
    );
  }
  return coreOk(validated.data);
}

export function upsertInteractionRule(
  document: SceneDocument,
  rule: InteractionRule,
): CoreResult<SceneDocument> {
  const next = touch(cloneDocument(document));
  const exists = rule.id in next.interactions.rules;
  next.interactions = {
    ...next.interactions,
    rules: {
      ...next.interactions.rules,
      [rule.id]: rule,
    },
    ruleOrder: exists
      ? [...next.interactions.ruleOrder]
      : [...next.interactions.ruleOrder, rule.id],
  };
  return commit(next);
}

export function deleteInteractionRule(
  document: SceneDocument,
  ruleId: string,
): CoreResult<SceneDocument> {
  if (!(ruleId in document.interactions.rules)) {
    return coreErr([
      { path: `interactions.rules.${ruleId}`, message: "Unknown rule id" },
    ]);
  }
  const next = touch(cloneDocument(document));
  const rules = { ...next.interactions.rules };
  delete rules[ruleId];
  next.interactions = {
    rules,
    ruleOrder: next.interactions.ruleOrder.filter((id) => id !== ruleId),
  };
  return commit(next);
}

export function setInteractionRuleEnabled(
  document: SceneDocument,
  ruleId: string,
  enabled: boolean,
): CoreResult<SceneDocument> {
  const rule = document.interactions.rules[ruleId];
  if (rule === undefined) {
    return coreErr([
      { path: `interactions.rules.${ruleId}`, message: "Unknown rule id" },
    ]);
  }
  const next = touch(cloneDocument(document));
  next.interactions = {
    ...next.interactions,
    rules: {
      ...next.interactions.rules,
      [ruleId]: { ...rule, enabled },
    },
  };
  return commit(next);
}

export function setMeshRigidBody(
  document: SceneDocument,
  objectId: string,
  rigidBody: RigidBodySpec | null,
): CoreResult<SceneDocument> {
  const object = document.objects[objectId];
  if (object === undefined) {
    return coreErr([{ path: `objects.${objectId}`, message: "Unknown object" }]);
  }
  if (object.type !== "mesh") {
    return coreErr([
      { path: `objects.${objectId}`, message: "Rigid body applies to meshes only" },
    ]);
  }
  const next = touch(cloneDocument(document));
  const updated = { ...object };
  if (rigidBody === null) {
    delete updated.rigidBody;
  } else {
    updated.rigidBody = rigidBody;
  }
  next.objects = { ...next.objects, [objectId]: updated };
  return commit(next);
}

export function setScenePhysics(
  document: SceneDocument,
  physics: ScenePhysics,
): CoreResult<SceneDocument> {
  const next = touch(cloneDocument(document));
  next.physics = structuredClone(physics);
  return commit(next);
}

export function upsertParticleSystem(
  document: SceneDocument,
  system: ParticleBurstSystem,
): CoreResult<SceneDocument> {
  const next = touch(cloneDocument(document));
  next.effects = {
    particleSystems: {
      ...next.effects.particleSystems,
      [system.id]: system,
    },
  };
  return commit(next);
}

export function deleteParticleSystem(
  document: SceneDocument,
  systemId: string,
): CoreResult<SceneDocument> {
  if (!(systemId in document.effects.particleSystems)) {
    return coreErr([
      {
        path: `effects.particleSystems.${systemId}`,
        message: "Unknown particle system",
      },
    ]);
  }
  const next = touch(cloneDocument(document));
  const particleSystems = { ...next.effects.particleSystems };
  delete particleSystems[systemId];
  next.effects = { particleSystems };
  return commit(next);
}

export function setSceneBloom(
  document: SceneDocument,
  bloom: BloomSettings | null,
): CoreResult<SceneDocument> {
  const next = touch(cloneDocument(document));
  if (bloom === null) {
    const existing = next.settings.postProcessing;
    if (existing?.bloom !== undefined) {
      const rest = { ...existing };
      delete rest.bloom;
      next.settings = {
        ...next.settings,
        postProcessing: Object.keys(rest).length === 0 ? undefined : rest,
      };
    }
  } else {
    next.settings = {
      ...next.settings,
      postProcessing: {
        ...next.settings.postProcessing,
        bloom,
      },
    };
  }
  return commit(next);
}