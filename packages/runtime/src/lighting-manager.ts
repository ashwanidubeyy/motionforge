import type { SceneLight } from "@motionforge/schema";
import {
  AmbientLight,
  Color,
  DirectionalLight,
  PointLight,
  SpotLight,
  type Light,
  type Object3D,
  type Scene,
} from "three";

function isAmbientLight(
  light: SceneLight,
): light is Extract<SceneLight, { type: "ambient" }> {
  return light.type === "ambient";
}

function isDirectionalLight(
  light: SceneLight,
): light is Extract<SceneLight, { type: "directional" }> {
  return light.type === "directional";
}

function isPointLight(
  light: SceneLight,
): light is Extract<SceneLight, { type: "point" }> {
  return light.type === "point";
}

function isSpotLight(
  light: SceneLight,
): light is Extract<SceneLight, { type: "spot" }> {
  return light.type === "spot";
}

function setWorldPosition(
  object: Object3D,
  x: number,
  y: number,
  z: number,
): void {
  object.position.set(x, y, z);
  object.updateMatrixWorld(true);
}

function lightInstanceMatches(existing: Light, lightData: SceneLight): boolean {
  if (isAmbientLight(lightData)) {
    return existing instanceof AmbientLight;
  }
  if (isDirectionalLight(lightData)) {
    return existing instanceof DirectionalLight;
  }
  if (isPointLight(lightData)) {
    return existing instanceof PointLight;
  }
  if (isSpotLight(lightData)) {
    return existing instanceof SpotLight;
  }
  return false;
}

function configureDirectionalShadow(light: DirectionalLight, enabled: boolean): void {
  light.castShadow = enabled;
  if (!enabled) {
    return;
  }
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.bias = 0.00005;
  light.shadow.normalBias = 0.05;
  light.shadow.radius = 2;
  const camera = light.shadow.camera;
  camera.near = 0.5;
  camera.far = 80;
  camera.left = -15;
  camera.right = 15;
  camera.top = 15;
  camera.bottom = -15;
  camera.updateProjectionMatrix();
}

function configureSpotShadow(light: SpotLight, enabled: boolean): void {
  light.castShadow = enabled;
  if (!enabled) {
    return;
  }
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.bias = 0.00005;
  light.shadow.normalBias = 0.05;
  light.shadow.radius = 2;
}

export class LightingManager {
  private readonly lightsById = new Map<string, Light>();

  private readonly targetByLightId = new Map<string, Object3D>();

  private scene: Scene | null = null;

  private shadowsEnabled = true;

  addLights(scene: Scene, lights: Record<string, SceneLight>): void {
    this.scene = scene;
    for (const lightId of Object.keys(lights)) {
      const lightData = lights[lightId];
      if (lightData === undefined) {
        continue;
      }
      this.addLight(scene, lightData);
    }
  }

  getLight(id: string): Light | undefined {
    return this.lightsById.get(id);
  }

  setShadowsEnabled(enabled: boolean): void {
    this.shadowsEnabled = enabled;
    for (const light of this.lightsById.values()) {
      if (light instanceof DirectionalLight) {
        configureDirectionalShadow(light, enabled);
      } else if (light instanceof SpotLight) {
        configureSpotShadow(light, enabled);
      }
    }
  }

  insertLight(lightData: SceneLight): boolean {
    if (this.scene === null || this.lightsById.has(lightData.id)) {
      return false;
    }
    this.addLight(this.scene, lightData);
    return this.lightsById.has(lightData.id);
  }

  updateLight(lightData: SceneLight): void {
    const existing = this.lightsById.get(lightData.id);
    if (existing === undefined) {
      if (this.scene !== null) {
        this.addLight(this.scene, lightData);
      }
      return;
    }
    if (!lightInstanceMatches(existing, lightData)) {
      this.removeLight(lightData.id);
      if (this.scene !== null) {
        this.addLight(this.scene, lightData);
      }
      return;
    }

    existing.color.set(lightData.color);
    if (isAmbientLight(lightData) && existing instanceof AmbientLight) {
      existing.intensity = lightData.intensity;
      return;
    }
    if (isDirectionalLight(lightData) && existing instanceof DirectionalLight) {
      existing.intensity = lightData.intensity;
      setWorldPosition(
        existing,
        lightData.position.x,
        lightData.position.y,
        lightData.position.z,
      );
      setWorldPosition(
        existing.target,
        lightData.target.x,
        lightData.target.y,
        lightData.target.z,
      );
      return;
    }
    if (isPointLight(lightData) && existing instanceof PointLight) {
      existing.intensity = lightData.intensity;
      existing.distance = lightData.distance;
      existing.decay = lightData.decay;
      setWorldPosition(
        existing,
        lightData.position.x,
        lightData.position.y,
        lightData.position.z,
      );
      return;
    }
    if (isSpotLight(lightData) && existing instanceof SpotLight) {
      existing.intensity = lightData.intensity;
      existing.distance = lightData.distance;
      existing.decay = lightData.decay;
      existing.angle = lightData.angle;
      existing.penumbra = lightData.penumbra;
      setWorldPosition(
        existing,
        lightData.position.x,
        lightData.position.y,
        lightData.position.z,
      );
      setWorldPosition(
        existing.target,
        lightData.target.x,
        lightData.target.y,
        lightData.target.z,
      );
    }
  }

  removeLight(id: string): void {
    const light = this.lightsById.get(id);
    if (light === undefined) {
      return;
    }
    const target = this.targetByLightId.get(id);
    if (target !== undefined) {
      target.removeFromParent();
      this.targetByLightId.delete(id);
    }
    light.removeFromParent();
    light.dispose();
    this.lightsById.delete(id);
  }

  dispose(): void {
    for (const id of [...this.lightsById.keys()]) {
      this.removeLight(id);
    }
    this.scene = null;
  }

  private addLight(scene: Scene, lightData: SceneLight): void {
    if (this.lightsById.has(lightData.id)) {
      return;
    }
    if (isAmbientLight(lightData)) {
      const light = new AmbientLight(
        new Color(lightData.color),
        lightData.intensity,
      );
      light.name = lightData.id;
      light.userData.motionforgeId = lightData.id;
      scene.add(light);
      this.lightsById.set(lightData.id, light);
      return;
    }
    if (isDirectionalLight(lightData)) {
      const directional = new DirectionalLight(
        new Color(lightData.color),
        lightData.intensity,
      );
      directional.name = lightData.id;
      directional.userData.motionforgeId = lightData.id;
      directional.position.set(
        lightData.position.x,
        lightData.position.y,
        lightData.position.z,
      );
      directional.target.position.set(
        lightData.target.x,
        lightData.target.y,
        lightData.target.z,
      );
      scene.add(directional);
      scene.add(directional.target);
      directional.updateMatrixWorld(true);
      directional.target.updateMatrixWorld(true);
      configureDirectionalShadow(directional, this.shadowsEnabled);
      this.lightsById.set(lightData.id, directional);
      this.targetByLightId.set(lightData.id, directional.target);
      return;
    }
    if (isPointLight(lightData)) {
      const point = new PointLight(
        new Color(lightData.color),
        lightData.intensity,
        lightData.distance,
        lightData.decay,
      );
      point.name = lightData.id;
      point.userData.motionforgeId = lightData.id;
      point.position.set(
        lightData.position.x,
        lightData.position.y,
        lightData.position.z,
      );
      scene.add(point);
      point.updateMatrixWorld(true);
      this.lightsById.set(lightData.id, point);
      return;
    }
    if (isSpotLight(lightData)) {
      const spot = new SpotLight(
        new Color(lightData.color),
        lightData.intensity,
        lightData.distance,
        lightData.angle,
        lightData.penumbra,
        lightData.decay,
      );
      spot.name = lightData.id;
      spot.userData.motionforgeId = lightData.id;
      spot.position.set(
        lightData.position.x,
        lightData.position.y,
        lightData.position.z,
      );
      spot.target.position.set(
        lightData.target.x,
        lightData.target.y,
        lightData.target.z,
      );
      scene.add(spot);
      scene.add(spot.target);
      spot.updateMatrixWorld(true);
      spot.target.updateMatrixWorld(true);
      configureSpotShadow(spot, this.shadowsEnabled);
      this.lightsById.set(lightData.id, spot);
      this.targetByLightId.set(lightData.id, spot.target);
    }
  }
}
