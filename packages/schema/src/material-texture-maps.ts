export const MATERIAL_TEXTURE_MAP_ASSET_FIELDS = [
  "mapAssetId",
  "roughnessMapAssetId",
  "metalnessMapAssetId",
  "normalMapAssetId",
] as const;

export type MaterialTextureMapAssetField =
  (typeof MATERIAL_TEXTURE_MAP_ASSET_FIELDS)[number];