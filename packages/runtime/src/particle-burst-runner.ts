import type { SceneDocument } from "@motionforge/schema";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Points,
  PointsMaterial,
  type Object3D,
} from "three";
import type { SceneHandle } from "./scene-handle.js";

type ActiveBurst = {
  points: Points<BufferGeometry, PointsMaterial>;
  startedAt: number;
  lifetime: number;
};

export class ParticleBurstRunner {
  private readonly handle: SceneHandle;

  private document: SceneDocument;

  private readonly bursts = new Map<string, ActiveBurst>();

  private disposed = false;

  constructor(handle: SceneHandle, document: SceneDocument) {
    this.handle = handle;
    this.document = document;
  }

  updateDocument(document: SceneDocument): void {
    if (this.disposed) {
      return;
    }
    this.document = document;
  }

  triggerBurst(systemId: string): void {
    if (this.disposed) {
      return;
    }
    const system = this.document.effects.particleSystems[systemId];
    if (system === undefined) {
      return;
    }
    const host = this.handle.getObject(system.hostObjectId);
    if (host === undefined) {
      return;
    }
    this.disposeBurst(systemId);
    const preset = system.preset;
    const positions = new Float32Array(preset.count * 3);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    const material = new PointsMaterial({
      size: 0.08,
      color: new Color(preset.color),
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    const points = new Points(geometry, material);
    points.position.set(0, 0, 0);
    host.add(points);
    this.bursts.set(systemId, {
      points,
      startedAt: performance.now() / 1000,
      lifetime: preset.lifetime,
    });
    this.seedVelocities(points, preset.initialSpeed);
  }

  step(nowSeconds: number): void {
    if (this.disposed) {
      return;
    }
    for (const [systemId, burst] of this.bursts.entries()) {
      const elapsed = nowSeconds - burst.startedAt;
      if (elapsed >= burst.lifetime) {
        this.disposeBurst(systemId);
        continue;
      }
      this.animateBurst(burst, elapsed);
    }
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    for (const systemId of [...this.bursts.keys()]) {
      this.disposeBurst(systemId);
    }
  }

  private seedVelocities(points: Points, speed: number): void {
    const attribute = points.geometry.getAttribute("position");
    if (!(attribute instanceof BufferAttribute)) {
      return;
    }
    const data = attribute.array as Float32Array;
    for (let index = 0; index < data.length; index += 3) {
      const direction = {
        x: Math.random() * 2 - 1,
        y: Math.random() * 2 - 1,
        z: Math.random() * 2 - 1,
      };
      const length = Math.hypot(direction.x, direction.y, direction.z) || 1;
      data[index] = (direction.x / length) * speed * 0.05;
      data[index + 1] = (direction.y / length) * speed * 0.05;
      data[index + 2] = (direction.z / length) * speed * 0.05;
    }
    attribute.needsUpdate = true;
    (points.userData as { burstVelocity?: Float32Array }).burstVelocity =
      data.slice();
  }

  private animateBurst(burst: ActiveBurst, elapsed: number): void {
    const attribute = burst.points.geometry.getAttribute("position");
    const velocity = (burst.points.userData as { burstVelocity?: Float32Array })
      .burstVelocity;
    if (!(attribute instanceof BufferAttribute) || velocity === undefined) {
      return;
    }
    const data = attribute.array as Float32Array;
    const fade = 1 - elapsed / burst.lifetime;
    for (let index = 0; index < data.length; index += 3) {
      const vx = velocity[index];
      const vy = velocity[index + 1];
      const vz = velocity[index + 2];
      if (vx === undefined || vy === undefined || vz === undefined) {
        continue;
      }
      data[index] = (data[index] ?? 0) + vx;
      data[index + 1] = (data[index + 1] ?? 0) + vy;
      data[index + 2] = (data[index + 2] ?? 0) + vz - 0.02 * elapsed;
    }
    attribute.needsUpdate = true;
    burst.points.material.opacity = Math.max(0, fade);
  }

  private disposeBurst(systemId: string): void {
    const burst = this.bursts.get(systemId);
    if (burst === undefined) {
      return;
    }
    detachAndDisposePoints(burst.points);
    this.bursts.delete(systemId);
  }
}

function detachAndDisposePoints(points: Points): void {
  const parent: Object3D | null = points.parent;
  if (parent !== null) {
    parent.remove(points);
  }
  points.geometry.dispose();
  const material = points.material;
  if (!Array.isArray(material)) {
    material.dispose();
  }
}