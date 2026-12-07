import type { SceneHandle } from "./scene-handle.js";

export type BuildSceneError = {
  path: string;
  message: string;
};

export type BuildSceneResult =
  | { ok: true; data: SceneHandle }
  | { ok: false; errors: BuildSceneError[] };

export function buildOk(handle: SceneHandle): BuildSceneResult {
  return { ok: true, data: handle };
}

export function buildErr(errors: BuildSceneError[]): BuildSceneResult {
  return { ok: false, errors };
}