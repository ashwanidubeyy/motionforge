import type { SceneDocument } from "@motionforge/schema";
import type { BuildSceneError } from "./build-results.js";

export function validateSceneForBuild(
  document: SceneDocument,
): BuildSceneError[] {
  const errors: BuildSceneError[] = [];

  const activeCamera = document.cameras[document.activeCameraId];
  if (activeCamera === undefined) {
    errors.push({
      path: "activeCameraId",
      message: `Unknown camera "${document.activeCameraId}"`,
    });
  } else {
    const cameraType = (activeCamera as { type: string }).type;
    if (cameraType !== "perspective") {
      errors.push({
        path: `cameras.${document.activeCameraId}.type`,
        message: `Unsupported camera type "${cameraType}"`,
      });
    }
  }

  for (const lightId of Object.keys(document.lights)) {
    const light = document.lights[lightId] as { type: string } | undefined;
    if (light === undefined) {
      continue;
    }
    const supported =
      light.type === "ambient" ||
      light.type === "directional" ||
      light.type === "point" ||
      light.type === "spot";
    if (!supported) {
      errors.push({
        path: `lights.${lightId}.type`,
        message: `Unsupported light type "${light.type}"`,
      });
    }
  }

  return errors;
}