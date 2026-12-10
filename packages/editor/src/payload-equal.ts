import { canonicalJsonStringify } from "@motionforge/core";
import type { EditorCommand } from "./command-types.js";

export function samePayload(left: unknown, right: unknown): boolean {
  return canonicalJsonStringify(left) === canonicalJsonStringify(right);
}

export function commandTargetKey(command: EditorCommand): string | null {
  switch (command.type) {
    case "addObject":
    case "deleteObject":
    case "groupObjects":
    case "ungroupObjects":
    case "duplicateObjects":
    case "applyObjectTransforms":
    case "setPivotOffset":
    case "addCollection":
    case "renameCollection":
    case "deleteCollection":
    case "setObjectCollection":
      return null;
    case "setTransform":
      return `setTransform:${command.objectId}`;
    case "rename":
      return `rename:${command.objectId}`;
    case "setMaterial":
      return command.kind === "assign"
        ? `setMaterial:assign:${command.objectId}`
        : `setMaterial:fields:${command.materialId}`;
    case "addMaterialAndAssign":
      return `addMaterialAndAssign:${command.objectId}`;
    case "upsertAssetManifestEntry":
      return `upsertAssetManifestEntry:${command.after.id}`;
    case "removeAssetManifestEntry":
      return `removeAssetManifestEntry:${command.entry.id}`;
    case "setCamera":
      return `setCamera:${command.cameraId}`;
    case "setParent":
      return `setParent:${command.objectId}`;
    case "setVisible":
      return `setVisible:${command.objectId}`;
    case "setLocked":
      return `setLocked:${command.objectId}`;
    case "setGeometry":
      return `setGeometry:${command.objectId}`;
    case "setLight":
      return `setLight:${command.lightId}`;
    case "setBackground":
      return "setBackground";
    case "setShadows":
      return "setShadows";
    case "setToneMapping":
      return "setToneMapping";
    case "setEnvironment":
      return "setEnvironment";
    case "setSceneName":
      return "setSceneName";
    case "createClip":
    case "deleteClip":
    case "addTrack":
    case "deleteTrack":
    case "addKeyframe":
    case "deleteKeyframe":
      return null;
    case "renameClip":
      return `renameClip:${command.clipId}`;
    case "setClipDuration":
      return `setClipDuration:${command.clipId}`;
    case "setClipLoop":
      return `setClipLoop:${command.clipId}`;
    case "updateKeyframe":
      return `updateKeyframe:${command.clipId}:${command.trackId}:${command.keyframeId}`;
    case "addInteraction":
    case "deleteInteraction":
    case "upsertParticleSystem":
    case "deleteParticleSystem":
      return null;
    case "updateInteraction":
      return `updateInteraction:${command.ruleId}`;
    case "setInteractionEnabled":
      return `setInteractionEnabled:${command.ruleId}`;
    case "setRigidBody":
      return `setRigidBody:${command.objectId}`;
    case "setPhysics":
      return "setPhysics";
    case "setBloom":
      return "setBloom";
    default: {
      const unreachable: never = command;
      return unreachable;
    }
  }
}

export function isNoOp(command: EditorCommand): boolean {
  switch (command.type) {
    case "addObject":
    case "deleteObject":
    case "groupObjects":
    case "ungroupObjects":
    case "duplicateObjects":
    case "applyObjectTransforms":
    case "setPivotOffset":
    case "addCollection":
    case "deleteCollection":
      return false;
    case "setTransform":
      return samePayload(command.before, command.after);
    case "rename":
      return command.before === command.after;
    case "setMaterial":
      return command.kind === "assign"
        ? command.before === command.after
        : samePayload(command.before, command.after);
    case "addMaterialAndAssign":
      return false;
    case "upsertAssetManifestEntry":
      return samePayload(command.before, command.after);
    case "removeAssetManifestEntry":
      return false;
    case "setCamera":
      return (
        command.activeCameraIdBefore === command.activeCameraIdAfter &&
        samePayload(command.before, command.after)
      );
    case "setParent":
      return (
        command.parentIdBefore === command.parentIdAfter &&
        samePayload(command.rootIdsBefore, command.rootIdsAfter)
      );
    case "setVisible":
      return command.before === command.after;
    case "setLocked":
      return command.before === command.after;
    case "renameCollection":
      return command.before === command.after;
    case "setObjectCollection":
      return command.before === command.after;
    case "setGeometry":
      return samePayload(command.before, command.after);
    case "setLight":
      return samePayload(command.before, command.after);
    case "setBackground":
      return command.before === command.after;
    case "setShadows":
      return command.before.enabled === command.after.enabled;
    case "setToneMapping":
      return command.before.exposure === command.after.exposure;
    case "setEnvironment":
      return samePayload(command.before, command.after);
    case "setSceneName":
      return command.before === command.after;
    case "createClip":
    case "deleteClip":
    case "addTrack":
    case "deleteTrack":
    case "addKeyframe":
    case "deleteKeyframe":
      return false;
    case "renameClip":
      return command.before === command.after;
    case "setClipDuration":
      return command.before === command.after;
    case "setClipLoop":
      return command.before === command.after;
    case "updateKeyframe":
      return samePayload(command.before, command.after);
    case "addInteraction":
    case "deleteInteraction":
    case "upsertParticleSystem":
    case "deleteParticleSystem":
      return false;
    case "updateInteraction":
      return samePayload(command.before, command.after);
    case "setInteractionEnabled":
      return command.before === command.after;
    case "setRigidBody":
      return samePayload(command.before, command.after);
    case "setPhysics":
      return samePayload(command.before, command.after);
    case "setBloom":
      return samePayload(command.before, command.after);
    default: {
      const unreachable: never = command;
      return unreachable;
    }
  }
}

export function coalesceCommands(
  previous: EditorCommand,
  next: EditorCommand,
): EditorCommand | null {
  const previousKey = commandTargetKey(previous);
  const nextKey = commandTargetKey(next);
  if (previousKey === null || previousKey !== nextKey) {
    return null;
  }
  switch (previous.type) {
    case "setTransform":
      if (next.type !== "setTransform") {
        return null;
      }
      return {
        ...previous,
        after: next.after,
        updatedAt: {
          before: previous.updatedAt.before,
          after: next.updatedAt.after,
        },
      };
    case "rename":
      if (next.type !== "rename") {
        return null;
      }
      return {
        ...previous,
        after: next.after,
        updatedAt: {
          before: previous.updatedAt.before,
          after: next.updatedAt.after,
        },
      };
    case "setMaterial":
      if (next.type !== "setMaterial" || previous.kind !== next.kind) {
        return null;
      }
      if (previous.kind === "assign" && next.kind === "assign") {
        return {
          ...previous,
          after: next.after,
          updatedAt: {
            before: previous.updatedAt.before,
            after: next.updatedAt.after,
          },
        };
      }
      if (previous.kind === "fields" && next.kind === "fields") {
        return {
          ...previous,
          after: next.after,
          updatedAt: {
            before: previous.updatedAt.before,
            after: next.updatedAt.after,
          },
        };
      }
      return null;
    case "setCamera":
      if (next.type !== "setCamera") {
        return null;
      }
      return {
        ...previous,
        after: next.after,
        activeCameraIdAfter: next.activeCameraIdAfter,
        updatedAt: {
          before: previous.updatedAt.before,
          after: next.updatedAt.after,
        },
      };
    case "setParent":
      if (next.type !== "setParent") {
        return null;
      }
      return {
        ...previous,
        parentIdAfter: next.parentIdAfter,
        rootIdsAfter: next.rootIdsAfter,
        updatedAt: {
          before: previous.updatedAt.before,
          after: next.updatedAt.after,
        },
      };
    case "setVisible":
      if (next.type !== "setVisible") {
        return null;
      }
      return {
        ...previous,
        after: next.after,
        updatedAt: {
          before: previous.updatedAt.before,
          after: next.updatedAt.after,
        },
      };
    case "setLocked":
      if (next.type !== "setLocked") {
        return null;
      }
      return {
        ...previous,
        after: next.after,
        updatedAt: {
          before: previous.updatedAt.before,
          after: next.updatedAt.after,
        },
      };
    case "setGeometry":
      if (next.type !== "setGeometry") {
        return null;
      }
      return {
        ...previous,
        after: next.after,
        updatedAt: {
          before: previous.updatedAt.before,
          after: next.updatedAt.after,
        },
      };
    case "setLight":
      if (next.type !== "setLight") {
        return null;
      }
      return {
        ...previous,
        after: next.after,
        updatedAt: {
          before: previous.updatedAt.before,
          after: next.updatedAt.after,
        },
      };
    case "setBackground":
      if (next.type !== "setBackground") {
        return null;
      }
      return {
        ...previous,
        after: next.after,
        updatedAt: {
          before: previous.updatedAt.before,
          after: next.updatedAt.after,
        },
      };
    case "setSceneName":
      if (next.type !== "setSceneName") {
        return null;
      }
      return { ...previous, after: next.after };
    case "renameClip":
      if (next.type !== "renameClip") {
        return null;
      }
      return {
        ...previous,
        after: next.after,
        updatedAt: {
          before: previous.updatedAt.before,
          after: next.updatedAt.after,
        },
      };
    case "setClipDuration":
      if (next.type !== "setClipDuration") {
        return null;
      }
      return {
        ...previous,
        after: next.after,
        updatedAt: {
          before: previous.updatedAt.before,
          after: next.updatedAt.after,
        },
      };
    case "setClipLoop":
      if (next.type !== "setClipLoop") {
        return null;
      }
      return {
        ...previous,
        after: next.after,
        updatedAt: {
          before: previous.updatedAt.before,
          after: next.updatedAt.after,
        },
      };
    case "updateKeyframe":
      if (next.type !== "updateKeyframe") {
        return null;
      }
      return {
        ...previous,
        after: next.after,
        updatedAt: {
          before: previous.updatedAt.before,
          after: next.updatedAt.after,
        },
      };
    default:
      return null;
  }
}
