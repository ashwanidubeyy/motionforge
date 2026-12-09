import type { SceneDocument } from "@motionforge/schema";
import type { ApplyDirection } from "./apply-command.js";
import type { Milestone4Command } from "./m4-command-types.js";

function clone<T>(value: T): T {
  return structuredClone(value);
}

function omitRecordKey<T extends Record<string, unknown>>(
  record: T,
  key: string,
): Omit<T, string> {
  const next = { ...record };
  delete next[key];
  return next;
}

export function applyM4Command(
  document: SceneDocument,
  command: Milestone4Command,
  direction: ApplyDirection,
): SceneDocument {
  switch (command.type) {
    case "addInteraction": {
      if (direction === "do") {
        return {
          ...document,
          interactions: {
            rules: {
              ...document.interactions.rules,
              [command.rule.id]: clone(command.rule),
            },
            ruleOrder: command.ruleOrderAfter,
          },
        };
      }
      const rules = omitRecordKey(document.interactions.rules, command.rule.id);
      return {
        ...document,
        interactions: {
          rules,
          ruleOrder: command.ruleOrderBefore,
        },
      };
    }
    case "deleteInteraction": {
      if (direction === "do") {
        const rules = omitRecordKey(document.interactions.rules, command.rule.id);
        return {
          ...document,
          interactions: {
            rules,
            ruleOrder: command.ruleOrderAfter,
          },
        };
      }
      return {
        ...document,
        interactions: {
          rules: {
            ...document.interactions.rules,
            [command.rule.id]: clone(command.rule),
          },
          ruleOrder: command.ruleOrderBefore,
        },
      };
    }
    case "updateInteraction": {
      const rule = direction === "do" ? command.after : command.before;
      return {
        ...document,
        interactions: {
          ...document.interactions,
          rules: {
            ...document.interactions.rules,
            [command.ruleId]: clone(rule),
          },
        },
      };
    }
    case "setInteractionEnabled": {
      const enabled = direction === "do" ? command.after : command.before;
      const existing = document.interactions.rules[command.ruleId];
      if (existing === undefined) {
        return document;
      }
      return {
        ...document,
        interactions: {
          ...document.interactions,
          rules: {
            ...document.interactions.rules,
            [command.ruleId]: { ...existing, enabled },
          },
        },
      };
    }
    case "setRigidBody": {
      const spec = direction === "do" ? command.after : command.before;
      const object = document.objects[command.objectId];
      if (object === undefined || object.type !== "mesh") {
        return document;
      }
      const updated = { ...object };
      if (spec === null) {
        delete updated.rigidBody;
      } else {
        updated.rigidBody = clone(spec);
      }
      return {
        ...document,
        objects: { ...document.objects, [command.objectId]: updated },
      };
    }
    case "setPhysics":
      return {
        ...document,
        physics: clone(direction === "do" ? command.after : command.before),
      };
    case "upsertParticleSystem": {
      if (direction === "do") {
        return {
          ...document,
          effects: {
            particleSystems: {
              ...document.effects.particleSystems,
              [command.after.id]: clone(command.after),
            },
          },
        };
      }
      if (command.before === null) {
        const particleSystems = omitRecordKey(
          document.effects.particleSystems,
          command.after.id,
        );
        return {
          ...document,
          effects: { particleSystems },
        };
      }
      return {
        ...document,
        effects: {
          particleSystems: {
            ...document.effects.particleSystems,
            [command.before.id]: clone(command.before),
          },
        },
      };
    }
    case "deleteParticleSystem": {
      if (direction === "do") {
        const particleSystems = omitRecordKey(
          document.effects.particleSystems,
          command.system.id,
        );
        return {
          ...document,
          effects: { particleSystems },
        };
      }
      return {
        ...document,
        effects: {
          particleSystems: {
            ...document.effects.particleSystems,
            [command.system.id]: clone(command.system),
          },
        },
      };
    }
    case "setBloom": {
      const bloom = direction === "do" ? command.after : command.before;
      if (bloom === null) {
        const existing = document.settings.postProcessing;
        if (existing?.bloom === undefined) {
          return document;
        }
        const rest = { ...existing };
        delete rest.bloom;
        return {
          ...document,
          settings: {
            ...document.settings,
            postProcessing:
              Object.keys(rest).length === 0 ? undefined : rest,
          },
        };
      }
      return {
        ...document,
        settings: {
          ...document.settings,
          postProcessing: {
            ...document.settings.postProcessing,
            bloom: clone(bloom),
          },
        },
      };
    }
    default: {
      const _exhaustive: never = command;
      return _exhaustive;
    }
  }
}