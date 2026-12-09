import type { SceneDocument, StandardMaterial } from "@motionforge/schema";
import {
  LinearSRGBColorSpace,
  MeshStandardMaterial,
  SRGBColorSpace,
  type Object3D,
  type Texture,
} from "three";
import { TextureLoader } from "three";
import type { BuildSceneError } from "./build-results.js";
import { disposeObject3DDeep } from "./dispose-object3d.js";
import { loadGltfModelFromUri } from "./gltf-model-loader.js";
import { resolveDocumentAssetUri } from "./resolve-scene-asset-uri.js";
import { RuntimeSceneHandle } from "./scene-handle.js";

export type ResolveDocumentAssetUri = (
  document: SceneDocument,
  assetId: string,
  baseUrl?: string,
) => string | undefined;

export type HydrateSceneAssetsOptions = {
  baseUrl?: string;
  loadTexture?: (uri: string) => Promise<Texture>;
  loadGltf?: (uri: string) => Promise<Object3D>;
  resolveAssetUri?: ResolveDocumentAssetUri;
};

export type HydrateSceneAssetsResult =
  | { ok: true }
  | { ok: false; errors: BuildSceneError[] };

type MaterialMapField =
  | "map"
  | "roughnessMap"
  | "metalnessMap"
  | "normalMap";

const MATERIAL_ASSET_FIELDS: Array<{
  assetField: keyof StandardMaterial;
  textureField: MaterialMapField;
  colorSpace: typeof SRGBColorSpace | typeof LinearSRGBColorSpace;
}> = [
  { assetField: "mapAssetId", textureField: "map", colorSpace: SRGBColorSpace },
  {
    assetField: "roughnessMapAssetId",
    textureField: "roughnessMap",
    colorSpace: LinearSRGBColorSpace,
  },
  {
    assetField: "metalnessMapAssetId",
    textureField: "metalnessMap",
    colorSpace: LinearSRGBColorSpace,
  },
  {
    assetField: "normalMapAssetId",
    textureField: "normalMap",
    colorSpace: LinearSRGBColorSpace,
  },
];

function applyTextureColorSpace(
  texture: Texture,
  colorSpace: typeof SRGBColorSpace | typeof LinearSRGBColorSpace,
): void {
  texture.colorSpace = colorSpace;
}

const textureLoader = new TextureLoader();

export class SceneAssetHydrationController {
  private generation = 0;

  cancel(): void {
    this.generation += 1;
  }

  async hydrate(
    document: SceneDocument,
    handle: RuntimeSceneHandle,
    options: HydrateSceneAssetsOptions = {},
  ): Promise<HydrateSceneAssetsResult> {
    const generation = this.generation;
    const errors: BuildSceneError[] = [];
    const registry = handle.getMaterialRegistry();
    const textureCache = new Map<string, Texture>();

    const loadTexture =
      options.loadTexture ??
      (async (uri: string): Promise<Texture> => {
        const cached = textureCache.get(uri);
        if (cached !== undefined) {
          return cached;
        }
        const texture = await textureLoader.loadAsync(uri);
        textureCache.set(uri, texture);
        handle.trackTexture(texture);
        return texture;
      });

    const loadGltf =
      options.loadGltf ??
      (async (uri: string): Promise<Object3D> => {
        const loaded = await loadGltfModelFromUri(uri);
        handle.addDisposeHook(() => {
          disposeObject3DDeep(loaded.root);
          loaded.dispose();
        });
        return loaded.root;
      });

    const resolveAsset =
      options.resolveAssetUri ??
      ((doc, assetId, baseUrl) =>
        resolveDocumentAssetUri(doc, assetId, baseUrl));

    await Promise.all(
      Object.values(document.materials).map(async (material) => {
        if (generation !== this.generation) {
          return;
        }
        const registryMaterial =
          registry.resolveStandardMaterialForHydration(material.id);
        if (registryMaterial === undefined) {
          return;
        }
        for (const mapping of MATERIAL_ASSET_FIELDS) {
          const assetId = material[mapping.assetField];
          if (typeof assetId !== "string" || assetId.length === 0) {
            registryMaterial[mapping.textureField] = null;
            continue;
          }
          const uri = resolveAsset(document, assetId, options.baseUrl);
          if (uri === undefined) {
            errors.push({
              path: `materials.${material.id}.${mapping.assetField}`,
              message: `Could not resolve asset "${assetId}"`,
            });
            continue;
          }
          try {
            const texture = await loadTexture(uri);
            if (generation !== this.generation) {
              return;
            }
            applyTextureColorSpace(texture, mapping.colorSpace);
            registryMaterial[mapping.textureField] = texture;
            registryMaterial.needsUpdate = true;
          } catch (error) {
            if (generation !== this.generation) {
              return;
            }
            errors.push({
              path: `materials.${material.id}.${mapping.assetField}`,
              message:
                error instanceof Error
                  ? error.message
                  : "Failed to load texture",
            });
          }
        }
        handle.syncMaterialTextureMaps(material.id);
      }),
    );

    await Promise.all(
      Object.values(document.objects).map(async (objectEntry) => {
        if (objectEntry.type !== "model") {
          return;
        }
        if (generation !== this.generation) {
          return;
        }
        const existing = handle.getObject(objectEntry.id);
        if (
          existing !== undefined &&
          existing.userData.motionforgeModelPending !== true
        ) {
          return;
        }
        const uri = resolveAsset(
          document,
          objectEntry.assetId,
          options.baseUrl,
        );
        if (uri === undefined) {
          errors.push({
            path: `objects.${objectEntry.id}.assetId`,
            message: `Could not resolve asset "${objectEntry.assetId}"`,
          });
          return;
        }
        try {
          const loadedRoot = await loadGltf(uri);
          if (generation !== this.generation) {
            return;
          }
          handle.mountLoadedModel(objectEntry, loadedRoot);
        } catch (error) {
          errors.push({
            path: `objects.${objectEntry.id}.assetId`,
            message:
              error instanceof Error ? error.message : "Failed to load model",
          });
        }
      }),
    );

    if (generation !== this.generation) {
      return { ok: true };
    }
    if (errors.length > 0) {
      return { ok: false, errors };
    }
    return { ok: true };
  }
}

export async function hydrateSceneAssets(
  document: SceneDocument,
  handle: RuntimeSceneHandle,
  options: HydrateSceneAssetsOptions = {},
): Promise<HydrateSceneAssetsResult> {
  const controller = new SceneAssetHydrationController();
  return controller.hydrate(document, handle, options);
}

export async function hydrateSceneAssetsForHandle(
  document: SceneDocument,
  handle: import("./scene-handle.js").SceneHandle,
  options: HydrateSceneAssetsOptions = {},
): Promise<HydrateSceneAssetsResult> {
  if (!(handle instanceof RuntimeSceneHandle)) {
    return { ok: true };
  }
  return hydrateSceneAssets(document, handle, options);
}

export function resolveSceneDocumentBaseUrl(
  _document: SceneDocument,
  explicitBaseUrl?: string,
): string | undefined {
  if (explicitBaseUrl !== undefined) {
    return explicitBaseUrl;
  }
  if (typeof window === "undefined") {
    return undefined;
  }
  const { origin } = window.location;
  return `${origin}/`;
}