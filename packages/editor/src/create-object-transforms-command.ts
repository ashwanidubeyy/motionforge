import { coreOk, coreErr, type CoreResult } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { samePayload } from "./payload-equal.js";
import type {
  CommandDraft,
  ObjectTransformChange,
} from "./command-types.js";

function clone<T>(value: T): T {
  return structuredClone(value);
}

function fail(path: string, message: string): CoreResult<never> {
  return coreErr([{ path, message }]);
}


export function createApplyObjectTransformsCommand(
  document: SceneDocument,
  changes: ObjectTransformChange[],
): CoreResult<CommandDraft> {
  if (changes.length === 0) {
    return fail("applyObjectTransforms", "No transform changes");
  }
  const normalized: ObjectTransformChange[] = [];
  for (const change of changes) {
    const object = document.objects[change.objectId];
    if (object === undefined) {
      return fail(`objects.${change.objectId}`, "Unknown object id");
    }
    if (samePayload(object.transform, change.after)) {
      continue;
    }
    normalized.push({
      objectId: change.objectId,
      before: clone(object.transform),
      after: clone(change.after),
    });
  }
  if (normalized.length === 0) {
    return fail("applyObjectTransforms", "No transform changes");
  }
  return coreOk({
    type: "applyObjectTransforms",
    changes: normalized,
  });
}