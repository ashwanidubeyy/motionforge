import { resolveAssetManifestUri } from "@motionforge/schema";
import type { SceneDocument } from "@motionforge/schema";

export function resolveDocumentAssetUri(
  document: Pick<SceneDocument, "assetManifest">,
  assetId: string,
  baseUrl?: string,
): string | undefined {
  const manifestUri = resolveAssetManifestUri(document.assetManifest, assetId);
  if (manifestUri === undefined) {
    return undefined;
  }
  return resolveSceneAssetUri(manifestUri, baseUrl);
}

export function resolveSceneAssetUri(uri: string, baseUrl?: string): string {
  if (
    uri.startsWith("http://") ||
    uri.startsWith("https://") ||
    uri.startsWith("data:") ||
    uri.startsWith("blob:")
  ) {
    return uri;
  }
  if (uri.startsWith("file:")) {
    return uri;
  }
  if (baseUrl === undefined || baseUrl.length === 0) {
    return uri;
  }
  try {
    return new URL(uri, baseUrl).toString();
  } catch {
    return uri;
  }
}