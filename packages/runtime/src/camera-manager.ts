import type { PerspectiveCamera as PerspectiveCameraData } from "@motionforge/schema";
import { PerspectiveCamera, Vector3 } from "three";

export class CameraManager {
  readonly camera: PerspectiveCamera;

  private readonly target = new Vector3();

  constructor(cameraData: PerspectiveCameraData, aspect: number) {
    this.camera = new PerspectiveCamera(
      cameraData.fov,
      aspect,
      cameraData.near,
      cameraData.far,
    );
    this.applyData(cameraData);
  }

  getTarget(): { x: number; y: number; z: number } {
    return { x: this.target.x, y: this.target.y, z: this.target.z };
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  updateCamera(cameraData: PerspectiveCameraData): void {
    if (this.camera.name !== cameraData.id) {
      return;
    }
    this.applyData(cameraData);
  }

  setActiveCamera(cameraData: PerspectiveCameraData): void {
    this.applyData(cameraData);
  }

  private applyData(cameraData: PerspectiveCameraData): void {
    this.camera.name = cameraData.id;
    this.camera.fov = cameraData.fov;
    this.camera.near = cameraData.near;
    this.camera.far = cameraData.far;
    this.camera.position.set(
      cameraData.position.x,
      cameraData.position.y,
      cameraData.position.z,
    );
    this.target.set(
      cameraData.target.x,
      cameraData.target.y,
      cameraData.target.z,
    );
    this.camera.lookAt(this.target);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
  }
}
