import type { PrimitiveKind } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";

const BASE_NAME: Record<PrimitiveKind, string> = {
  sphere: "Sphere",
  cube: "Cube",
  plane: "Plane",
  cylinder: "Cylinder",
  torus: "Torus",
  cone: "Cone",
  capsule: "Capsule",
};

export function allocatePrimitiveName(
  document: SceneDocument,
  kind: PrimitiveKind,
): string {
  const base = BASE_NAME[kind];
  const existing = new Set(
    Object.values(document.objects).map((object) => object.name),
  );
  if (!existing.has(base)) {
    return base;
  }
  let index = 2;
  while (existing.has(`${base} ${String(index)}`)) {
    index += 1;
  }
  return `${base} ${String(index)}`;
}