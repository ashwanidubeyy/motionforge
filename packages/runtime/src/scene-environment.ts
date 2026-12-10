import type { EnvironmentSettings, SceneDocument } from "@motionforge/schema";
import {
  EquirectangularReflectionMapping,
  LinearSRGBColorSpace,
  PMREMGenerator,
  SRGBColorSpace,
  type Scene,
  type Texture,
  type WebGLRenderer,
} from "three";
import { TextureLoader } from "three";
import type { ResolveDocumentAssetUri } from "./scene-asset-hydrator.js";

const textureLoader = new TextureLoader();

export type SceneEnvironmentState = {
  pmrem: PMREMGenerator;
  environmentTexture: Texture | null;
  sourceTexture: Texture | null;
};

export function createSceneEnvironmentState(
  renderer: WebGLRenderer,
): SceneEnvironmentState {
  return {
    pmrem: new PMREMGenerator(renderer),
    environmentTexture: null,
    sourceTexture: null,
  };
}

export function disposeSceneEnvironmentState(state: SceneEnvironmentState): void {
  state.pmrem.dispose();
  state.environmentTexture?.dispose();
  state.sourceTexture?.dispose();
}

function readEnvironment(
  settings: SceneDocument["settings"],
): EnvironmentSettings | undefined {
  if (!("environment" in settings)) {
    return undefined;
  }
  return settings.environment;
}

export async function applyDocumentEnvironment(
  scene: Scene,
  document: SceneDocument,
  state: SceneEnvironmentState,
  resolveAssetUri: ResolveDocumentAssetUri,
  baseUrl?: string,
): Promise<string | null> {
  const environment = readEnvironment(document.settings);
  state.environmentTexture?.dispose();
  state.sourceTexture?.dispose();
  state.environmentTexture = null;
  state.sourceTexture = null;
  scene.environment = null;

  if (environment === undefined || environment.kind === "none") {
    return null;
  }

  const uri = resolveAssetUri(document, environment.mapAssetId, baseUrl);
  if (uri === undefined) {
    return `Could not resolve environment asset "${environment.mapAssetId}"`;
  }

  let source: Texture;
  try {
    source = await textureLoader.loadAsync(uri);
  } catch {
    return "Failed to load environment map";
  }

  source.mapping = EquirectangularReflectionMapping;
  source.colorSpace = SRGBColorSpace;
  const envTexture = state.pmrem.fromEquirectangular(source).texture;
  envTexture.colorSpace = LinearSRGBColorSpace;
  state.sourceTexture = source;
  state.environmentTexture = envTexture;
  scene.environment = envTexture;
  return null;
}