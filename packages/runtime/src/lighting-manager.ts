import type { SceneLight } from "@motionforge/schema";
import { AmbientLight, Color, DirectionalLight } from "three";
import type { Scene } from "three";

function isAmbientLight(light: SceneLight): light is Extract<SceneLight, { type: "ambient" }> {
  return light.type === "ambient";
}

function isDirectionalLight(
  light: SceneLight,
): light is Extract<SceneLight, { type: "directional" }> {
  return light.type === "directional";
}

export class LightingManager {
  addLights(scene: Scene, lights: Record<string, SceneLight>): void {
    for (const lightId of Object.keys(lights)) {
      const lightData = lights[lightId];
      if (lightData === undefined) {
        continue;
      }
      if (isAmbientLight(lightData)) {
        const light = new AmbientLight(
          new Color(lightData.color),
          lightData.intensity,
        );
        light.name = lightData.id;
        scene.add(light);
        continue;
      }
      if (isDirectionalLight(lightData)) {
        const directional = new DirectionalLight(
          new Color(lightData.color),
          lightData.intensity,
        );
        directional.name = lightData.id;
        directional.position.set(5, 10, 7);
        scene.add(directional);
      }
    }
  }
}