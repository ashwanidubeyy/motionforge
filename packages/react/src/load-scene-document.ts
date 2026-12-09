import { deserializeScene } from "@motionforge/core";
import { validateSceneDocument, type SceneDocument } from "@motionforge/schema";
import type { MotionForgeAppError } from "@motionforge/runtime";

export type SceneInput = SceneDocument | string | URL;

export type LoadSceneDocumentResult =
  | { ok: true; document: SceneDocument }
  | { ok: false; errors: MotionForgeAppError[] };

function mapValidationErrors(
  errors: Array<{ path: string; message: string }>,
): MotionForgeAppError[] {
  return errors.map((issue) => ({
    path: issue.path,
    message: issue.message,
  }));
}

export async function loadSceneDocument(
  scene: SceneInput,
): Promise<LoadSceneDocumentResult> {
  if (typeof scene !== "string" && scene instanceof URL === false) {
    const validated = validateSceneDocument(scene);
    if (!validated.ok) {
      return { ok: false, errors: mapValidationErrors(validated.errors) };
    }
    return { ok: true, document: validated.data };
  }

  const text =
    scene instanceof URL
      ? await fetch(scene.toString()).then(async (response) => {
          if (!response.ok) {
            throw new Error(
              `Failed to fetch scene (${response.status} ${response.statusText})`,
            );
          }
          return response.text();
        })
      : scene;

  const deserialized = deserializeScene(text);
  if (!deserialized.ok) {
    return { ok: false, errors: deserialized.errors };
  }
  return { ok: true, document: deserialized.data };
}