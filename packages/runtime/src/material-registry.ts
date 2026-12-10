import type { StandardMaterial } from "@motionforge/schema";
import {
  Color,
  MeshStandardMaterial,
  type Material,
  type Mesh,
} from "three";
import type { BufferGeometry } from "three";

type RegistryEntry = {
  material: MeshStandardMaterial;
  refCount: number;
};

export function readMaterialOpacity(material: StandardMaterial): number {
  return material.opacity ?? 1;
}

function applyStandardMaterial(
  target: MeshStandardMaterial,
  source: StandardMaterial,
): void {
  const opacity = readMaterialOpacity(source);
  target.color.set(source.color);
  target.emissive.set(source.emissive);
  target.emissiveIntensity = source.emissiveIntensity;
  target.roughness = source.roughness;
  target.metalness = source.metalness;
  target.opacity = opacity;
  target.transparent = opacity < 1;
  target.depthWrite = opacity >= 1;
}

export function applyTextureMaps(
  source: MeshStandardMaterial,
  target: MeshStandardMaterial,
): void {
  target.map = source.map;
  target.roughnessMap = source.roughnessMap;
  target.metalnessMap = source.metalnessMap;
  target.normalMap = source.normalMap;
}

function createMeshStandardMaterial(source: StandardMaterial): MeshStandardMaterial {
  const opacity = readMaterialOpacity(source);
  return new MeshStandardMaterial({
    color: new Color(source.color),
    emissive: new Color(source.emissive),
    emissiveIntensity: source.emissiveIntensity,
    roughness: source.roughness,
    metalness: source.metalness,
    opacity,
    transparent: opacity < 1,
    depthWrite: opacity >= 1,
  });
}

export class MaterialRegistry {
  private readonly definitions: Record<string, StandardMaterial>;

  private readonly entries = new Map<string, RegistryEntry>();

  constructor(definitions: Record<string, StandardMaterial>) {
    this.definitions = { ...definitions };
  }

  acquire(materialId: string): Material {
    const definition = this.definitions[materialId];
    if (definition === undefined) {
      throw new Error(`Unknown material id "${materialId}"`);
    }
    let entry = this.entries.get(materialId);
    if (entry === undefined) {
      entry = {
        material: createMeshStandardMaterial(definition),
        refCount: 0,
      };
      this.entries.set(materialId, entry);
    }
    entry.refCount += 1;
    return entry.material;
  }

  release(materialId: string): void {
    const entry = this.entries.get(materialId);
    if (entry === undefined) {
      return;
    }
    entry.refCount -= 1;
    if (entry.refCount <= 0) {
      entry.material.dispose();
      this.entries.delete(materialId);
    }
  }

  updateMaterial(materialId: string, material: StandardMaterial): void {
    this.definitions[materialId] = material;
    const entry = this.entries.get(materialId);
    if (entry !== undefined) {
      applyStandardMaterial(entry.material, material);
    }
  }

  getMaterial(materialId: string): Material | undefined {
    return this.entries.get(materialId)?.material;
  }

  resolveStandardMaterialForHydration(
    materialId: string,
  ): MeshStandardMaterial | undefined {
    const definition = this.definitions[materialId];
    if (definition === undefined) {
      return undefined;
    }
    let entry = this.entries.get(materialId);
    if (entry === undefined) {
      entry = {
        material: createMeshStandardMaterial(definition),
        refCount: 0,
      };
      this.entries.set(materialId, entry);
    }
    return entry.material;
  }

  disposeAll(): void {
    for (const entry of this.entries.values()) {
      entry.material.dispose();
    }
    this.entries.clear();
  }
}

export function readMeshMaterialId(mesh: {
  userData: Record<string, unknown>;
}): string | undefined {
  const value = mesh.userData.motionforgeMaterialId;
  return typeof value === "string" ? value : undefined;
}

export function assignMeshMaterial(
  mesh: Mesh<BufferGeometry, Material>,
  registry: MaterialRegistry,
  materialId: string,
): void {
  const previousId = readMeshMaterialId(mesh);
  if (previousId === materialId) {
    return;
  }
  if (previousId !== undefined) {
    registry.release(previousId);
  }
  mesh.material = registry.acquire(materialId);
  mesh.userData.motionforgeMaterialId = materialId;
}