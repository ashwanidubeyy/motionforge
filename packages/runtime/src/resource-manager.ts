import type { BufferGeometry, Mesh } from "three";
import type { Material } from "three";

export class ResourceManager {
  private readonly geometries = new Set<BufferGeometry>();

  private disposed = false;

  trackGeometry(geometry: BufferGeometry): BufferGeometry {
    this.geometries.add(geometry);
    return geometry;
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
  }
}