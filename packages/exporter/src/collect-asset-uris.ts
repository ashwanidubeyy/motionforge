import type { SceneDocument } from "@motionforge/schema";

export type CollectedAssetRef = {
  id: string;
  uri: string;
};

export function collectAssetRefs(document: SceneDocument): CollectedAssetRef[] {
  const byId = new Map<string, string>();
  for (const entry of document.assetManifest) {
    byId.set(entry.id, entry.uri);
  }
  for (const material of Object.values(document.materials)) {
    const maps = material as {
      mapUri?: string;
      roughnessMapUri?: string;
      metalnessMapUri?: string;
    };
    if (typeof maps.mapUri === "string" && maps.mapUri.length > 0) {
      byId.set(`material-map:${material.id}`, maps.mapUri);
    }
    if (
      typeof maps.roughnessMapUri === "string" &&
      maps.roughnessMapUri.length > 0
    ) {
      byId.set(
        `material-roughness:${material.id}`,
        maps.roughnessMapUri,
      );
    }
    if (
      typeof maps.metalnessMapUri === "string" &&
      maps.metalnessMapUri.length > 0
    ) {
      byId.set(
        `material-metalness:${material.id}`,
        maps.metalnessMapUri,
      );
    }
  }
  return [...byId.entries()].map(([id, uri]) => ({ id, uri }));
}