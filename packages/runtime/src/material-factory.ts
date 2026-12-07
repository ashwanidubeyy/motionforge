import { MeshStandardMaterial } from "three";
import type { Material } from "three";
import type { ResourceManager } from "./resource-manager.js";

export class MaterialFactory {
  readonly defaultMeshMaterial: Material;

  constructor(resources: ResourceManager) {
    this.defaultMeshMaterial = resources.trackMaterial(
      new MeshStandardMaterial({ color: 0xb8b8b8, metalness: 0.05, roughness: 0.7 }),
    );
  }
}