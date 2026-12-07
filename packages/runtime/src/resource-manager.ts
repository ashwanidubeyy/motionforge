import type { BufferGeometry, Material, Mesh } from "three";

export class ResourceManager {
  private readonly geometries = new Set<BufferGeometry>();

  private readonly materials = new Set<Material>();

  private disposed = false;

  trackGeometry(geometry: BufferGeometry): BufferGeometry {
    this.geometries.add(geometry);
    return geometry;
  }

  trackMaterial(material: Material): Material {
    this.materials.add(material);
    return material;
  }

  releaseGeometry(geometry: BufferGeometry): void {
    if (this.disposed) {
      return;
    }
    if (this.geometries.delete(geometry)) {
      geometry.dispose();
    }
  }

  releaseMeshGeometry(mesh: Mesh<BufferGeometry, Material>): void {
    this.releaseGeometry(mesh.geometry);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    for (const geometry of this.geometries) {
      geometry.dispose();
    }
    this.geometries.clear();
    for (const material of this.materials) {
      material.dispose();
    }
    this.materials.clear();
  }
}