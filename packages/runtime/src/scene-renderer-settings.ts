import type { SceneDocument } from "@motionforge/schema";
import {
  ACESFilmicToneMapping,
  PCFSoftShadowMap,
  type WebGLRenderer,
} from "three";

export function readShadowsEnabled(
  settings: SceneDocument["settings"],
): boolean {
  return settings.shadows?.enabled ?? true;
}

export function readToneMappingExposure(
  settings: SceneDocument["settings"],
): number {
  return settings.toneMapping?.exposure ?? 1;
}

export function applyRendererPresentation(
  renderer: WebGLRenderer,
  settings: SceneDocument["settings"],
): void {
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = readToneMappingExposure(settings);
  const shadowMap = renderer.shadowMap;
  if (shadowMap !== undefined) {
    shadowMap.enabled = readShadowsEnabled(settings);
    shadowMap.type = PCFSoftShadowMap;
  }
}