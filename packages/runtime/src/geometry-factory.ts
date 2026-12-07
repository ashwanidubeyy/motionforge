import type { MeshGeometry } from "@motionforge/schema";
import { BoxGeometry, PlaneGeometry, SphereGeometry } from "three";
import type { BufferGeometry } from "three";
import type { ResourceManager } from "./resource-manager.js";

export class GeometryFactory {
  constructor(private readonly resources: ResourceManager) {}

  create(geometry: MeshGeometry): BufferGeometry {
    if (geometry.type === "box") {
      return this.resources.trackGeometry(
        new BoxGeometry(geometry.width, geometry.height, geometry.depth),
      );
    }
    if (geometry.type === "sphere") {
      return this.resources.trackGeometry(
        new SphereGeometry(geometry.radius, 32, 16),
      );
    }
    // PlaneGeometry is centered on the origin in the XY plane; the mesh
    // normal points along +Z (Three.js default).
    return this.resources.trackGeometry(
      new PlaneGeometry(geometry.width, geometry.height),
    );
  }
}