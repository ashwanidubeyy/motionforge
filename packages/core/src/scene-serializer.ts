import {
  validateSceneDocument,
  type SceneDocument,
  type SceneValidationError,
} from "@motionforge/schema";
import { canonicalJsonStringify } from "./canonical-json.js";
import { coreErr, coreOk, type CoreResult } from "./results.js";

function mapValidationErrors(
  errors: SceneValidationError[],
): CoreResult<string> {
  return coreErr(
    errors.map((issue) => ({
      path: issue.path,
      message: issue.message,
    })),
  );
}

export function serializeScene(scene: SceneDocument): CoreResult<string> {
  const validated = validateSceneDocument(scene);
  if (!validated.ok) {
    return mapValidationErrors(validated.errors);
  }

  const json = canonicalJsonStringify(validated.data);
  return coreOk(json);
}