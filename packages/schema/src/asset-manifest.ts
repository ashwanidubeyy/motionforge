import type { AssetManifestKind } from "./scene-schema-v2.js";

export type AssetManifestEntry = {
  id: string;
  uri: string;
  kind?: AssetManifestKind;
};

export function findAssetManifestEntry(
  manifest: readonly AssetManifestEntry[],
  assetId: string,
): AssetManifestEntry | undefined {
  return manifest.find((entry) => entry.id === assetId);
}

export function resolveAssetManifestUri(
  manifest: readonly AssetManifestEntry[],
  assetId: string,
): string | undefined {
  return findAssetManifestEntry(manifest, assetId)?.uri;
}

export function inferAssetKindFromUri(uri: string): AssetManifestKind | undefined {
  const pathPart = uri.split("?")[0]?.split("#")[0] ?? uri;
  const extension = pathPart.includes(".")
    ? pathPart.slice(pathPart.lastIndexOf(".") + 1).toLowerCase()
    : "";
  if (extension === "glb" || extension === "gltf") {
    return "model";
  }
  if (
    extension === "png" ||
    extension === "jpg" ||
    extension === "jpeg" ||
    extension === "webp" ||
    extension === "ktx2"
  ) {
    return "image";
  }
  if (extension === "bin") {
    return "buffer";
  }
  return undefined;
}

export function isModelAssetUri(uri: string): boolean {
  return inferAssetKindFromUri(uri) === "model";
}

export function portableTextureAssetUri(
  assetId: string,
  fileName: string,
): string {
  const base = fileName.trim().length > 0 ? fileName.trim() : "texture";
  const safe = base.replaceAll(/[^\w.-]+/gu, "-").replaceAll(/^-+|-+$/gu, "");
  const stem = safe.length > 0 ? safe : "texture";
  return `./assets/${assetId}-${stem}`;
}