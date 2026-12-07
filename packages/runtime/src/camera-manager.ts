import type { PerspectiveCamera as PerspectiveCameraData } from "@motionforge/schema";
import { PerspectiveCamera, Vector3 } from "three";

const targetVector = new Vector3();

export class CameraManager {
  readonly camera: PerspectiveCamera;

  constructor(cameraData: PerspectiveCameraData, aspect: number) {
    this.camera = new PerspectiveCamera(
      cameraData.fov,
      aspect,
      cameraData.near,
      cameraData.far,
    );
    this.camera.name = cameraData.id;
    this.camera.position.set(
      cameraData.position.x,
      cameraData.position.y,
      cameraData.position.z,
    );
    targetVector.set(
      cameraData.target.x,
      cameraData.target.y,
      cameraData.target.z,
    );
    this.camera.lookAt(targetVector);
    this.camera.updateProjectionMatrix();
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }
}