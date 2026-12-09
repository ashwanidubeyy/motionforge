import type { Transform, Vec3 } from "@motionforge/schema";
import type { TransformGizmoMode } from "../stores/viewport-store";
import { degreesToRadians } from "../inspector/angle-units";

export type ArrowNudgeInput = {
  dx: number;
  dz: number;
  dy: number;
};

export const KEYBOARD_TRANSLATE_STEP = 0.1;
export const KEYBOARD_TRANSLATE_STEP_LARGE = 0.5;
export const KEYBOARD_ROTATE_STEP_DEGREES = 5;
export const KEYBOARD_SCALE_STEP = 0.05;

const ARROW_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);

export function isTransformArrowKey(key: string): boolean {
  return ARROW_KEYS.has(key);
}

export function arrowNudgeFromPressedKeys(
  pressed: ReadonlySet<string>,
  modifiers: { altKey: boolean },
): ArrowNudgeInput | null {
  const left = pressed.has("ArrowLeft");
  const right = pressed.has("ArrowRight");
  const up = pressed.has("ArrowUp");
  const down = pressed.has("ArrowDown");
  if (!left && !right && !up && !down) {
    return null;
  }
  let dx = 0;
  let dz = 0;
  let dy = 0;
  if (left) {
    dx -= 1;
  }
  if (right) {
    dx += 1;
  }
  if (modifiers.altKey) {
    if (up) {
      dy += 1;
    }
    if (down) {
      dy -= 1;
    }
  } else {
    if (up) {
      dz += 1;
    }
    if (down) {
      dz -= 1;
    }
  }
  if (dx === 0 && dz === 0 && dy === 0) {
    return null;
  }
  return { dx, dz, dy };
}

function patchVec3(
  vector: Vec3,
  axis: keyof Vec3,
  delta: number,
): Vec3 {
  return { ...vector, [axis]: vector[axis] + delta };
}

export function nudgeTransformLocal(
  transform: Transform,
  mode: TransformGizmoMode,
  input: ArrowNudgeInput,
  translateStep: number,
): Transform | null {
  const rotateStep = degreesToRadians(KEYBOARD_ROTATE_STEP_DEGREES);
  if (mode === "translate") {
    const step = translateStep;
    return {
      ...transform,
      position: {
        x: transform.position.x + input.dx * step,
        y: transform.position.y + input.dy * step,
        z: transform.position.z + input.dz * step,
      },
    };
  }
  if (mode === "rotate") {
    return {
      ...transform,
      rotation: {
        x: transform.rotation.x + input.dz * rotateStep,
        y: transform.rotation.y + input.dx * rotateStep,
        z: transform.rotation.z + input.dy * rotateStep,
      },
    };
  }
  let scale = transform.scale;
  if (input.dx !== 0) {
    const nextX = scale.x + input.dx * KEYBOARD_SCALE_STEP;
    if (nextX <= 0 || !Number.isFinite(nextX)) {
      return null;
    }
    scale = patchVec3(scale, "x", input.dx * KEYBOARD_SCALE_STEP);
  }
  if (input.dz !== 0) {
    const nextZ = scale.z + input.dz * KEYBOARD_SCALE_STEP;
    if (nextZ <= 0 || !Number.isFinite(nextZ)) {
      return null;
    }
    scale = patchVec3(scale, "z", input.dz * KEYBOARD_SCALE_STEP);
  }
  if (input.dy !== 0) {
    const nextY = scale.y + input.dy * KEYBOARD_SCALE_STEP;
    if (nextY <= 0 || !Number.isFinite(nextY)) {
      return null;
    }
    scale = patchVec3(scale, "y", input.dy * KEYBOARD_SCALE_STEP);
  }
  return { ...transform, scale };
}