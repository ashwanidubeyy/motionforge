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
    const mapAssetId = material.mapAssetId;
    if (mapAssetId !== undefined) {
      const uri = byId.get(mapAssetId);
      if (uri !== undefined) {
        byId.set(mapAssetId, uri);
      }
    }
    const roughnessMapAssetId = material.roughnessMapAssetId;
    if (roughnessMapAssetId !== undefined) {
      const uri = byId.get(roughnessMapAssetId);
      if (uri !== undefined) {
        byId.set(roughnessMapAssetId, uri);
      }
    }
    const metalnessMapAssetId = material.metalnessMapAssetId;
    if (metalnessMapAssetId !== undefined) {
      const uri = byId.get(metalnessMapAssetId);
      if (uri !== undefined) {
        byId.set(metalnessMapAssetId, uri);
      }
    }
    const normalMapAssetId = material.normalMapAssetId;
    if (normalMapAssetId !== undefined) {
      const uri = byId.get(normalMapAssetId);
      if (uri !== undefined) {
        byId.set(normalMapAssetId, uri);
      }
    }
  }
  return [...byId.entries()].map(([id, uri]) => ({ id, uri }));
}