import { createSetLightCommand } from "@motionforge/editor";
import type { SceneDocument, Vec3 } from "@motionforge/schema";
import type { Object3D, Vector3 } from "three";
import { UI } from "../constants/ui";
import { executeSceneCommand } from "../actions/scene-command-executor";

function vec3Equal(left: Vec3, right: Vec3): boolean {
  return (
    left.x === right.x && left.y === right.y && left.z === right.z
  );
}

export function positionFromObject3D(object: Object3D): Vec3 {
  return {
    x: object.position.x,
    y: object.position.y,
    z: object.position.z,
  };
}

export function applyPositionToObject3D(object: Object3D, position: Vec3): void {
  object.position.set(position.x, position.y, position.z);
  object.updateMatrix();
  object.updateMatrixWorld(true);
}

export function documentPositionForLight(
  document: SceneDocument,
  lightId: string,
): Vec3 | null {
  const light = document.lights[lightId];
  if (light === undefined || !("position" in light)) {
    return null;
  }
  return light.position;
}

export type LightPositionCommitResult =
  | { kind: "no-change" }
  | { kind: "applied" }
  | {
      kind: "reverted";
      message: string;
      revertPosition: Vec3;
    };

export function handleLightPositionDragEnd(params: {
  document: SceneDocument;
  lightId: string;
  object3D: Object3D;
}): LightPositionCommitResult {
  const existing = params.document.lights[params.lightId];
  if (existing === undefined || !("position" in existing)) {
    const revertPosition = documentPositionForLight(
      params.document,
      params.lightId,
    );
    if (revertPosition === null) {
      return {
        kind: "reverted",
        message: UI.transform.invalidCommit,
        revertPosition: positionFromObject3D(params.object3D),
      };
    }
    return {
      kind: "reverted",
      message: UI.transform.invalidCommit,
      revertPosition,
    };
  }
  const proposed = positionFromObject3D(params.object3D);
  if (vec3Equal(existing.position, proposed)) {
    return { kind: "no-change" };
  }
  const draft = createSetLightCommand(params.document, {
    ...existing,
    position: proposed,
  });
  if (!draft.ok) {
    return {
      kind: "reverted",
      message: UI.transform.invalidCommit,
      revertPosition: existing.position,
    };
  }
  const executed = executeSceneCommand(draft.data);
  if (!executed.ok) {
    return {
      kind: "reverted",
      message: UI.transform.invalidCommit,
      revertPosition: existing.position,
    };
  }
  return { kind: "applied" };
}

export type LightIntensityCommitResult =
  | { kind: "no-change" }
  | { kind: "applied" }
  | {
      kind: "reverted";
      message: string;
      revertIntensity: number;
    };

export function averageScaleFactor(
  baseline: Vector3,
  current: Vector3,
): number {
  const factors: number[] = [];
  if (baseline.x !== 0 && Number.isFinite(current.x / baseline.x)) {
    factors.push(current.x / baseline.x);
  }
  if (baseline.y !== 0 && Number.isFinite(current.y / baseline.y)) {
    factors.push(current.y / baseline.y);
  }
  if (baseline.z !== 0 && Number.isFinite(current.z / baseline.z)) {
    factors.push(current.z / baseline.z);
  }
  if (factors.length === 0) {
    return 1;
  }
  return factors.reduce((sum, value) => sum + value, 0) / factors.length;
}

export function applyHelperScale(object: Object3D, scale: Vector3): void {
  object.scale.copy(scale);
  object.updateMatrix();
  object.updateMatrixWorld(true);
}

export function handleLightIntensityScaleDragEnd(params: {
  document: SceneDocument;
  lightId: string;
  object3D: Object3D;
  baselineScale: Vector3;
  baselineIntensity: number;
}): LightIntensityCommitResult {
  const existing = params.document.lights[params.lightId];
  if (existing === undefined) {
    return {
      kind: "reverted",
      message: UI.transform.invalidCommit,
      revertIntensity: params.baselineIntensity,
    };
  }
  const factor = averageScaleFactor(
    params.baselineScale,
    params.object3D.scale,
  );
  if (!Number.isFinite(factor) || factor <= 0) {
    return {
      kind: "reverted",
      message: UI.transform.invalidCommit,
      revertIntensity: existing.intensity,
    };
  }
  const proposedIntensity = params.baselineIntensity * factor;
  if (!Number.isFinite(proposedIntensity) || proposedIntensity < 0) {
    return {
      kind: "reverted",
      message: UI.transform.invalidCommit,
      revertIntensity: existing.intensity,
    };
  }
  if (proposedIntensity === existing.intensity) {
    return { kind: "no-change" };
  }
  const draft = createSetLightCommand(params.document, {
    ...existing,
    intensity: proposedIntensity,
  });
  if (!draft.ok) {
    return {
      kind: "reverted",
      message: UI.transform.invalidCommit,
      revertIntensity: existing.intensity,
    };
  }
  const executed = executeSceneCommand(draft.data);
  if (!executed.ok) {
    return {
      kind: "reverted",
      message: UI.transform.invalidCommit,
      revertIntensity: existing.intensity,
    };
  }
  return { kind: "applied" };
}