import type { MeshGeometry } from "@motionforge/schema";

export function meshGeometryEqual(
  left: MeshGeometry,
  right: MeshGeometry,
): boolean {
  if (left.type !== right.type) {
    return false;
  }
  switch (left.type) {
    case "box":
      return (
        right.type === "box" &&
        left.width === right.width &&
        left.height === right.height &&
        left.depth === right.depth
      );
    case "sphere":
      return right.type === "sphere" && left.radius === right.radius;
    case "plane":
      return (
        right.type === "plane" &&
        left.width === right.width &&
        left.height === right.height
      );
    case "cylinder":
      return (
        right.type === "cylinder" &&
        left.radiusTop === right.radiusTop &&
        left.radiusBottom === right.radiusBottom &&
        left.height === right.height &&
        left.radialSegments === right.radialSegments &&
        left.heightSegments === right.heightSegments
      );
    case "torus":
      return (
        right.type === "torus" &&
        left.radius === right.radius &&
        left.tube === right.tube &&
        left.radialSegments === right.radialSegments &&
        left.tubularSegments === right.tubularSegments
      );
    case "cone":
      return (
        right.type === "cone" &&
        left.radius === right.radius &&
        left.height === right.height &&
        left.radialSegments === right.radialSegments &&
        left.heightSegments === right.heightSegments
      );
    case "capsule":
      return (
        right.type === "capsule" &&
        left.radius === right.radius &&
        left.length === right.length &&
        left.capSegments === right.capSegments &&
        left.radialSegments === right.radialSegments
      );
    case "buffer":
      if (right.type !== "buffer") {
        return false;
      }
      if (left.positions.length !== right.positions.length) {
        return false;
      }
      for (let index = 0; index < left.positions.length; index += 1) {
        if (left.positions[index] !== right.positions[index]) {
          return false;
        }
      }
      return true;
    default: {
      const unreachable: never = left;
      return unreachable === right;
    }
  }
}