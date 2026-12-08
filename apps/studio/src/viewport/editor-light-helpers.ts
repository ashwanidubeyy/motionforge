import type { SceneLight } from "@motionforge/schema";
import {
  BufferGeometry,
  ConeGeometry,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  OctahedronGeometry,
  SphereGeometry,
  type Object3D,
} from "three";
import type { SelectionTarget } from "../stores/selection-store";

export const EDITOR_LIGHT_HELPER_ROOT_NAME = "editor-light-helpers";
export const EDITOR_ONLY_USER_DATA_KEY = "motionforgeEditorOnly";
const EDITOR_LIGHT_SELECTION_KEY = "motionforgeLightSelection";

export type PositionedEditorLight = {
  id: string;
  type: "directional" | "point" | "spot";
  position: { x: number; y: number; z: number };
  color: string;
  intensity: number;
};

export function editorLightHelperIntensityScale(intensity: number): number {
  if (!Number.isFinite(intensity) || intensity <= 0) {
    return 0.75;
  }
  return Math.max(0.75, Math.sqrt(intensity));
}

export function editorLightHelperDisplayScale(
  intensity: number,
  selected: boolean,
): number {
  const base = editorLightHelperIntensityScale(intensity);
  return selected ? base * 1.4 : base;
}

export function listPositionedLights(
  lights: Record<string, SceneLight>,
): PositionedEditorLight[] {
  const positioned: PositionedEditorLight[] = [];
  for (const light of Object.values(lights)) {
    if (light.type === "ambient") {
      continue;
    }
    positioned.push({
      id: light.id,
      type: light.type,
      position: light.position,
      color: light.color,
      intensity: light.intensity,
    });
  }
  return positioned;
}

function geometryFor(type: PositionedEditorLight["type"]): BufferGeometry {
  if (type === "point") {
    return new SphereGeometry(0.35, 16, 12);
  }
  if (type === "spot") {
    return new ConeGeometry(0.22, 0.55, 12);
  }
  return new OctahedronGeometry(0.4);
}

export function editorLightHelperName(id: string): string {
  return `editor-light-helper:${id}`;
}

export function findEditorLightHelperMesh(
  sceneRoot: Object3D,
  lightId: string,
): Mesh | undefined {
  const helperRoot = sceneRoot.getObjectByName(EDITOR_LIGHT_HELPER_ROOT_NAME);
  if (helperRoot === undefined) {
    return undefined;
  }
  const mesh = helperRoot.getObjectByName(editorLightHelperName(lightId));
  return mesh instanceof Mesh ? mesh : undefined;
}

export function editorLightHelperBasicMaterial(object: Object3D): MeshBasicMaterial {
  if (!(object instanceof Mesh)) {
    throw new Error("expected Mesh editor light helper");
  }
  const material: unknown = object.material;
  if (material instanceof MeshBasicMaterial) {
    return material;
  }
  if (Array.isArray(material)) {
    const first: unknown = material[0];
    if (first instanceof MeshBasicMaterial) {
      return first;
    }
  }
  throw new Error("expected MeshBasicMaterial on editor light helper");
}

export function createEditorLightHelperMesh(
  light: PositionedEditorLight,
): Mesh {
  const mesh = new Mesh(
    geometryFor(light.type),
    new MeshBasicMaterial({
      color: light.color,
      toneMapped: false,
    }),
  );
  mesh.name = editorLightHelperName(light.id);
  mesh.position.set(light.position.x, light.position.y, light.position.z);
  const size = editorLightHelperIntensityScale(light.intensity);
  mesh.scale.setScalar(size);
  mesh.userData[EDITOR_ONLY_USER_DATA_KEY] = true;
  const selection: SelectionTarget = { kind: "light", id: light.id };
  mesh.userData[EDITOR_LIGHT_SELECTION_KEY] = selection;
  return mesh;
}

export function fillEditorLightHelperGroup(
  group: Group,
  lights: Record<string, SceneLight>,
): void {
  disposeEditorLightHelperGroup(group);
  group.name = EDITOR_LIGHT_HELPER_ROOT_NAME;
  group.userData[EDITOR_ONLY_USER_DATA_KEY] = true;
  for (const light of listPositionedLights(lights)) {
    group.add(createEditorLightHelperMesh(light));
  }
}

export function createEditorLightHelperGroup(
  lights: Record<string, SceneLight>,
): Group {
  const group = new Group();
  fillEditorLightHelperGroup(group, lights);
  return group;
}

function readLightSelection(value: unknown): SelectionTarget | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  if (!("kind" in value) || !("id" in value)) {
    return null;
  }
  const kind = value.kind;
  const id = value.id;
  if (kind !== "light" || typeof id !== "string" || id.length === 0) {
    return null;
  }
  return { kind: "light", id };
}

export function lightSelectionFromObject(
  object: Object3D,
): SelectionTarget | null {
  let current: Object3D | null = object;
  while (current !== null) {
    const selection = readLightSelection(
      current.userData[EDITOR_LIGHT_SELECTION_KEY],
    );
    if (selection !== null) {
      return selection;
    }
    current = current.parent;
  }
  return null;
}

export function disposeEditorLightHelperMesh(object: Object3D): void {
  if (!(object instanceof Mesh)) {
    return;
  }
  const geometry: unknown = object.geometry;
  if (geometry instanceof BufferGeometry) {
    geometry.dispose();
  }
  const material: unknown = object.material;
  if (material instanceof Material) {
    material.dispose();
    return;
  }
  if (!Array.isArray(material)) {
    return;
  }
  for (const entry of material) {
    if (entry instanceof Material) {
      entry.dispose();
    }
  }
}

export function disposeEditorLightHelperGroup(group: Group): void {
  for (const child of [...group.children]) {
    group.remove(child);
    disposeEditorLightHelperMesh(child);
  }
}
