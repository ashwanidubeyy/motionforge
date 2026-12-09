import type { PrimitiveKind } from "@motionforge/core";
import type { Transform } from "@motionforge/schema";

const IDENTITY_SCALE = { x: 1, y: 1, z: 1 } as const;
const ZERO_ROTATION = { x: 0, y: 0, z: 0 } as const;

export function defaultTransformForPrimitive(kind: PrimitiveKind): Transform {
  if (kind === "sphere") {
    return {
      position: { x: 0, y: 0.5, z: 0 },
      rotation: ZERO_ROTATION,
      scale: IDENTITY_SCALE,
    };
  }
  if (kind === "cube") {
    return {
      position: { x: 0, y: 0.5, z: 0 },
      rotation: ZERO_ROTATION,
      scale: IDENTITY_SCALE,
    };
  }
  if (kind === "cylinder") {
    return {
      position: { x: 0, y: 0.5, z: 0 },
      rotation: ZERO_ROTATION,
      scale: IDENTITY_SCALE,
    };
  }
  if (kind === "torus") {
    return {
      position: { x: 0, y: 0.2, z: 0 },
      rotation: { x: Math.PI / 2, y: 0, z: 0 },
      scale: IDENTITY_SCALE,
    };
  }
  if (kind === "cone" || kind === "capsule") {
    return {
      position: { x: 0, y: 0.5, z: 0 },
      rotation: ZERO_ROTATION,
      scale: IDENTITY_SCALE,
    };
  }
  return {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: -Math.PI / 2, y: 0, z: 0 },
    scale: IDENTITY_SCALE,
  };
}