import { z } from "zod";
import { collectCrossReferenceIssues } from "./cross-ref.js";
import {
  sceneDocumentSchemaV2,
  type SceneDocumentV2,
} from "./scene-schema-v2.js";
import type { SceneValidationError } from "./validate.js";

export type SceneValidationResultV2 =
  | { ok: true; data: SceneDocumentV2 }
  | { ok: false; errors: SceneValidationError[] };

function formatZodIssues(error: z.ZodError): SceneValidationError[] {
  return error.issues.map((issue) => ({
    path: issue.path.length > 0 ? issue.path.join(".") : "(root)",
    message: issue.message,
  }));
}

export function validateSceneDocumentV2(
  input: unknown,
): SceneValidationResultV2 {
  const parsed = sceneDocumentSchemaV2.safeParse(input);
  if (!parsed.success) {
    return { ok: false, errors: formatZodIssues(parsed.error) };
  }

  const crossIssues = collectCrossReferenceIssues(parsed.data);
  if (crossIssues.length > 0) {
    return { ok: false, errors: crossIssues };
  }

  return { ok: true, data: parsed.data };
}