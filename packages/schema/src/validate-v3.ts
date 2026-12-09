import { z } from "zod";
import { collectCrossReferenceIssues } from "./cross-ref.js";
import {
  sceneDocumentSchemaV3,
  type SceneDocumentV3,
} from "./scene-schema-v3.js";
import type { SceneValidationError } from "./validate.js";

export type SceneValidationResultV3 =
  | { ok: true; data: SceneDocumentV3 }
  | { ok: false; errors: SceneValidationError[] };

function formatZodIssues(error: z.ZodError): SceneValidationError[] {
  return error.issues.map((issue) => ({
    path: issue.path.length > 0 ? issue.path.join(".") : "(root)",
    message: issue.message,
  }));
}

export function validateSceneDocumentV3(
  input: unknown,
): SceneValidationResultV3 {
  const parsed = sceneDocumentSchemaV3.safeParse(input);
  if (!parsed.success) {
    return { ok: false, errors: formatZodIssues(parsed.error) };
  }

  const crossIssues = collectCrossReferenceIssues(parsed.data);
  if (crossIssues.length > 0) {
    return { ok: false, errors: crossIssues };
  }

  return { ok: true, data: parsed.data };
}