import type { StandardMaterial } from "./scene-schema.js";

export const DEFAULT_MATERIAL_ID = "material-default";

export const defaultStandardMaterialRecord: StandardMaterial = {
  id: DEFAULT_MATERIAL_ID,
  name: "Default",
  type: "standard",
  color: "#b8b8b8",
  emissive: "#000000",
  emissiveIntensity: 0,
  roughness: 0.7,
  metalness: 0.05,
};

export const migratedDirectionalLightPosition = { x: 5, y: 10, z: 7 } as const;

export const migratedDirectionalLightTarget = { x: 0, y: 0, z: 0 } as const;

export const migratedPointLightDistance = 0;

export const migratedPointLightDecay = 2;

export const migratedCylinderHeightSegments = 1;