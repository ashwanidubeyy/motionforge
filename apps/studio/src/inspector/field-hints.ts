import { UI } from "../constants/ui";

type Axis = "x" | "y" | "z";
type TransformComponent = "position" | "rotation" | "scale";

function transformKey(
  component: TransformComponent,
  axis: Axis,
): keyof typeof UI.tips.inspector.transform {
  return `${component}${axis.toUpperCase()}` as keyof typeof UI.tips.inspector.transform;
}

export function transformAxisHint(
  component: TransformComponent,
  axis: Axis,
): string {
  return UI.tips.inspector.transform[transformKey(component, axis)];
}

export type Vec3HintGroup =
  | "lightPosition"
  | "lightTarget"
  | "cameraPosition"
  | "cameraTarget"
  | "gravity";

export function vec3GroupAxisHint(group: Vec3HintGroup, axis: Axis): string {
  const key = `${group}${axis.toUpperCase()}` as keyof typeof UI.tips.inspector.vec3;
  return UI.tips.inspector.vec3[key];
}

export function geometryParamHint(key: string): string {
  const map = UI.tips.inspector.geometry as Record<string, string>;
  return map[key] ?? `Edit ${key} of the mesh primitive.`;
}