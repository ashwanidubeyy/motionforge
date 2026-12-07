import { createDefaultScene } from "@motionforge/core";

export type EditorCameraConfig = {
  fov: number;
  near: number;
  far: number;
  position: [number, number, number];
  target: [number, number, number];
  backgroundColor: string;
};

export function getEditorCameraConfigFromDefaultScene(): EditorCameraConfig {
  const document = createDefaultScene();
  const camera = document.cameras[document.activeCameraId];
  if (camera === undefined) {
    throw new Error("Default scene is missing its active camera");
  }

  return {
    fov: camera.fov,
    near: camera.near,
    far: camera.far,
    position: [camera.position.x, camera.position.y, camera.position.z],
    target: [camera.target.x, camera.target.y, camera.target.z],
    backgroundColor: document.settings.backgroundColor,
  };
}