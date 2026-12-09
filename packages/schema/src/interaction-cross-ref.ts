import type { InteractionAction, SceneInteractions } from "./interaction-schema.js";
import type { SceneAnimations } from "./animation-schema.js";
import type { SceneEffects } from "./effects-schema.js";
import type { ValidationIssue } from "./cross-ref.js";

function validateAction(
  action: InteractionAction,
  path: string,
  clipIds: Set<string>,
  objectIds: Set<string>,
  cameraIds: Set<string>,
  particleSystemIds: Set<string>,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  switch (action.kind) {
    case "playClip":
    case "pauseClip":
    case "stopClip":
    case "toggleClip":
    case "setClipTime":
      if (!clipIds.has(action.clipId)) {
        issues.push({
          path: `${path}.clipId`,
          message: `Unknown clip "${action.clipId}"`,
        });
      }
      if (action.kind === "setClipTime" && action.timeExpression.clipEnd < action.timeExpression.clipStart) {
        issues.push({
          path: `${path}.timeExpression`,
          message: "clipEnd must be >= clipStart",
        });
      }
      break;
    case "setObjectVisible":
      if (!objectIds.has(action.objectId)) {
        issues.push({
          path: `${path}.objectId`,
          message: `Unknown object "${action.objectId}"`,
        });
      }
      break;
    case "setActiveCamera":
      if (!cameraIds.has(action.cameraId)) {
        issues.push({
          path: `${path}.cameraId`,
          message: `Unknown camera "${action.cameraId}"`,
        });
      }
      break;
    case "triggerParticleBurst":
      if (!particleSystemIds.has(action.systemId)) {
        issues.push({
          path: `${path}.systemId`,
          message: `Unknown particle system "${action.systemId}"`,
        });
      }
      break;
    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
  return issues;
}

export function collectInteractionCrossReferenceIssues(
  interactions: SceneInteractions,
  animations: SceneAnimations,
  effects: SceneEffects,
  objectIds: Set<string>,
  cameraIds: Set<string>,
  registerEntityId: (id: string, ownerPath: string) => void,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const ruleIds = Object.keys(interactions.rules);
  const ruleIdSet = new Set(ruleIds);
  const clipIds = new Set(Object.keys(animations.clips));
  const particleSystemIds = new Set(Object.keys(effects.particleSystems));

  if (ruleIds.length !== ruleIdSet.size) {
    issues.push({
      path: "interactions.rules",
      message: "Rule record contains duplicate keys",
    });
  }

  const orderSet = new Set(interactions.ruleOrder);
  if (orderSet.size !== interactions.ruleOrder.length) {
    issues.push({
      path: "interactions.ruleOrder",
      message: "ruleOrder contains duplicate entries",
    });
  }

  for (const orderedId of interactions.ruleOrder) {
    if (!ruleIdSet.has(orderedId)) {
      issues.push({
        path: "interactions.ruleOrder",
        message: `Unknown rule id "${orderedId}" in ruleOrder`,
      });
    }
  }

  for (const ruleId of ruleIds) {
    if (!interactions.ruleOrder.includes(ruleId)) {
      issues.push({
        path: "interactions.ruleOrder",
        message: `Rule "${ruleId}" is missing from ruleOrder`,
      });
    }
    const rule = interactions.rules[ruleId];
    if (rule === undefined) {
      continue;
    }
    const rulePath = `interactions.rules.${ruleId}`;
    registerEntityId(ruleId, rulePath);
    if (rule.id !== ruleId) {
      issues.push({
        path: `${rulePath}.id`,
        message: "Rule id field must match its record key",
      });
    }

    if (rule.trigger.kind !== "sceneLoad" && rule.trigger.kind !== "scrollProgress") {
      const targetId = rule.trigger.targetObjectId;
      if (!objectIds.has(targetId)) {
        issues.push({
          path: `${rulePath}.trigger.targetObjectId`,
          message: `Unknown target object "${targetId}"`,
        });
      }
    }

    for (let actionIndex = 0; actionIndex < rule.actions.length; actionIndex += 1) {
      const action = rule.actions[actionIndex];
      if (action === undefined) {
        continue;
      }
      issues.push(
        ...validateAction(
          action,
          `${rulePath}.actions[${String(actionIndex)}]`,
          clipIds,
          objectIds,
          cameraIds,
          particleSystemIds,
        ),
      );
    }
  }

  for (const [systemId, system] of Object.entries(effects.particleSystems)) {
    const systemPath = `effects.particleSystems.${systemId}`;
    registerEntityId(systemId, systemPath);
    if (system.id !== systemId) {
      issues.push({
        path: `${systemPath}.id`,
        message: "Particle system id field must match its record key",
      });
    }
    if (!objectIds.has(system.hostObjectId)) {
      issues.push({
        path: `${systemPath}.hostObjectId`,
        message: `Unknown host object "${system.hostObjectId}"`,
      });
    }
  }

  return issues;
}