import type { MeshGeometry } from "@motionforge/schema";
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
} from "three";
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
    if (geometry.type === "plane") {
      return this.resources.trackGeometry(
        new PlaneGeometry(geometry.width, geometry.height),
      );
    }
    if (geometry.type === "cylinder") {
      return this.resources.trackGeometry(
        new CylinderGeometry(
          geometry.radiusTop,
          geometry.radiusBottom,
          geometry.height,
          geometry.radialSegments,
          geometry.heightSegments,
        ),
      );
    }
    if (geometry.type === "torus") {
      // Three.js TorusGeometry(radius, tube, radialSegments, tubularSegments):
      // radialSegments = segments around the tube cross-section;
      // tubularSegments = segments along the ring (see three/src/geometries/TorusGeometry.js).
      return this.resources.trackGeometry(
        new TorusGeometry(
          geometry.radius,
          geometry.tube,
          geometry.radialSegments,
          geometry.tubularSegments,
        ),
      );
    }
    if (geometry.type === "cone") {
      return this.resources.trackGeometry(
        new ConeGeometry(
          geometry.radius,
          geometry.height,
          geometry.radialSegments,
          geometry.heightSegments,
        ),
      );
    }
    if (geometry.type === "capsule") {
      return this.resources.trackGeometry(
        new CapsuleGeometry(
          geometry.radius,
          geometry.length,
          geometry.capSegments,
          geometry.radialSegments,
        ),
      );
    }
    if (geometry.type === "buffer") {
      const buffer = new BufferGeometry();
      buffer.setAttribute(
        "position",
        new BufferAttribute(new Float32Array(geometry.positions), 3),
      );
      buffer.computeVertexNormals();
      buffer.computeBoundingBox();
      buffer.computeBoundingSphere();
      return this.resources.trackGeometry(buffer);
    }
    const unreachable: never = geometry;
    throw new Error(`Unsupported geometry type "${String(unreachable)}"`);
  }
}