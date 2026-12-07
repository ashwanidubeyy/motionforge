import { z } from "zod";
import { sceneDocumentSchemaV1, type SceneDocumentV1 } from "./scene-schema-v1.js";
import type { SceneValidationError } from "./validate.js";

export type SceneValidationResultV1 =
  | { ok: true; data: SceneDocumentV1 }
  | { ok: false; errors: SceneValidationError[] };

function formatZodIssues(error: z.ZodError): SceneValidationError[] {
  return error.issues.map((issue) => ({
    path: issue.path.length > 0 ? issue.path.join(".") : "(root)",
    message: issue.message,
  }));
}

export function validateSceneDocumentV1(
  input: unknown,
): SceneValidationResultV1 {
  const parsed = sceneDocumentSchemaV1.safeParse(input);
  if (!parsed.success) {
    return { ok: false, errors: formatZodIssues(parsed.error) };
  }
  return { ok: true, data: parsed.data };
}