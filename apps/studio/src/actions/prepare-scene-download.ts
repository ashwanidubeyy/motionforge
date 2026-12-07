import { serializeScene, type CoreError } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { sanitizeSceneFilename } from "./sanitize-scene-filename";

export type PrepareSceneDownloadResult =
  | { ok: true; filename: string; text: string }
  | { ok: false; errors: CoreError[] };

export function prepareSceneDownload(
  document: SceneDocument,
): PrepareSceneDownloadResult {
  const serialized = serializeScene(document);
  if (!serialized.ok) {
    return { ok: false, errors: serialized.errors };
  }
  const baseName = sanitizeSceneFilename(document.metadata.name);
  return {
    ok: true,
    filename: `${baseName}.json`,
    text: serialized.data,
  };
}