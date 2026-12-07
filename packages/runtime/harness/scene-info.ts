import type { SceneHandle } from "@motionforge/runtime";
import {
  AmbientLight,
  DirectionalLight,
  HemisphereLight,
  Light,
  PointLight,
  SpotLight,
} from "three";

export type SceneInfoObject = {
  id: string;
  name: string;
};

export type SceneInfoCamera = {
  fov: number;
  near: number;
  far: number;
  position: { x: number; y: number; z: number };
};

export type SceneInfoLight = {
  type: string;
  intensity: number;
};

export type SceneInfoSnapshot = {
  objectCount: number;
  objects: SceneInfoObject[];
  camera: SceneInfoCamera;
  lights: SceneInfoLight[];
};

function lightTypeLabel(light: Light): string {
  if (light instanceof AmbientLight) {
    return "ambient";
  }
  if (light instanceof DirectionalLight) {
    return "directional";
  }
  if (light instanceof HemisphereLight) {
    return "hemisphere";
  }
  if (light instanceof PointLight) {
    return "point";
  }
  if (light instanceof SpotLight) {
    return "spot";
  }
  return "light";
}

export function collectSceneInfoSnapshot(handle: SceneHandle): SceneInfoSnapshot {
  const objects: SceneInfoObject[] = [];
  for (const [id, object] of handle.objectMap.entries()) {
    objects.push({
      id,
      name: object.name.length > 0 ? object.name : "(unnamed)",
    });
  }
  objects.sort((a, b) => a.id.localeCompare(b.id));

  const lights: SceneInfoLight[] = [];
  for (const child of handle.scene.children) {
    if (child instanceof Light) {
      lights.push({
        type: lightTypeLabel(child),
        intensity: child.intensity,
      });
    }
  }

  return {
    objectCount: handle.objectMap.size,
    objects,
    camera: {
      fov: handle.camera.fov,
      near: handle.camera.near,
      far: handle.camera.far,
      position: {
        x: handle.camera.position.x,
        y: handle.camera.position.y,
        z: handle.camera.position.z,
      },
    },
    lights,
  };
}

function formatNumber(value: number): string {
  const rounded = Math.round(value * 10_000) / 10_000;
  if (Number.isInteger(rounded)) {
    return String(rounded);
  }
  return String(rounded);
}

export function formatSceneInfo(snapshot: SceneInfoSnapshot): string {
  const lines: string[] = [];
  lines.push(`Objects: ${String(snapshot.objectCount)}`);
  lines.push("");
  for (const object of snapshot.objects) {
    lines.push(`• ${object.name} (${object.id})`);
  }
  lines.push("");
  lines.push("Camera (active)");
  lines.push(
    `  fov ${formatNumber(snapshot.camera.fov)}, near ${formatNumber(snapshot.camera.near)}, far ${formatNumber(snapshot.camera.far)}`,
  );
  lines.push(
    `  position (${formatNumber(snapshot.camera.position.x)}, ${formatNumber(snapshot.camera.position.y)}, ${formatNumber(snapshot.camera.position.z)})`,
  );
  lines.push("");
  lines.push("Lights");
  if (snapshot.lights.length === 0) {
    lines.push("  (none)");
  } else {
    for (const light of snapshot.lights) {
      lines.push(`  ${light.type}, intensity ${formatNumber(light.intensity)}`);
    }
  }
  return lines.join("\n");
}

export function formatSceneInfoFromHandle(handle: SceneHandle): string {
  return formatSceneInfo(collectSceneInfoSnapshot(handle));
}