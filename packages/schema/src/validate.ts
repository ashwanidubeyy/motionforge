import { z } from "zod";
import { collectCrossReferenceIssues } from "./cross-ref.js";
import { sceneDocumentSchema, type SceneDocument } from "./scene-schema.js";

export type SceneValidationError = {
  path: string;
  message: string;
};

export type SceneValidationResult =
  | { ok: true; data: SceneDocument }
  | { ok: false; errors: SceneValidationError[] };

function formatZodIssues(error: z.ZodError): SceneValidationError[] {
  return error.issues.map((issue) => ({
    path: issue.path.length > 0 ? issue.path.join(".") : "(root)",
    message: issue.message,
  }));
}

export function validateSceneDocument(
  input: unknown,
): SceneValidationResult {
  const parsed = sceneDocumentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, errors: formatZodIssues(parsed.error) };
  }

  const crossIssues = collectCrossReferenceIssues(parsed.data);
  if (crossIssues.length > 0) {
    return { ok: false, errors: crossIssues };
  }

  return { ok: true, data: parsed.data };
}