import { deserializeScene, type CoreError } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { SCENE_FILE_MAX_BYTES } from "./scene-file-constants";

export type ParseSceneFileResult =
  | { ok: true; document: SceneDocument }
  | { ok: false; errors: CoreError[] };

function asNonJsonError(message: string): ParseSceneFileResult {
  return {
    ok: false,
    errors: [{ path: "(file)", message }],
  };
}

export function parseSceneFileText(params: {
  text: string;
  byteLength: number;
  mimeType: string;
  fileName: string;
}): ParseSceneFileResult {
  if (params.byteLength > SCENE_FILE_MAX_BYTES) {
    return asNonJsonError(
      `File exceeds maximum size of ${String(SCENE_FILE_MAX_BYTES)} bytes`,
    );
  }
  const lowerName = params.fileName.toLowerCase();
  const mime = params.mimeType.toLowerCase();
  const mimeOk =
    mime.length === 0 ||
    mime === "application/json" ||
    mime.endsWith("+json");
  if (!lowerName.endsWith(".json") && !mimeOk) {
    return asNonJsonError("Expected a .json scene file");
  }
  const trimmed = params.text.trim();
  if (trimmed.length === 0) {
    return {
      ok: false,
      errors: [{ path: "(root)", message: "Expected a JSON document string" }],
    };
  }
  if (trimmed.startsWith("<")) {
    return asNonJsonError("Expected JSON, not HTML or markup");
  }
  try {
    const probe = JSON.parse(trimmed) as unknown;
    if (probe === null || typeof probe !== "object" || Array.isArray(probe)) {
      return {
        ok: false,
        errors: [
          { path: "(root)", message: "Scene document must be a JSON object" },
        ],
      };
    }
  } catch {
    return {
      ok: false,
      errors: [{ path: "(root)", message: "Invalid JSON syntax" }],
    };
  }
  const deserialized = deserializeScene(trimmed);
  if (!deserialized.ok) {
    return { ok: false, errors: deserialized.errors };
  }
  return { ok: true, document: deserialized.data };
}