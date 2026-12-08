import { createDefaultScene } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";

export type EditorCameraConfig = {
  fov: number;
  near: number;
  far: number;
  position: [number, number, number];
  target: [number, number, number];
  backgroundColor: string;
};

export function getEditorCameraConfigFromDocument(
  document: SceneDocument,
): EditorCameraConfig {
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

export function getEditorCameraConfigFromDefaultScene(): EditorCameraConfig {
  return getEditorCameraConfigFromDocument(createDefaultScene());
}

export type EditorCameraConfigSnapshot = {
  epoch: number;
  config: EditorCameraConfig;
};

export function resolveEditorCameraConfig(
  epoch: number,
  document: SceneDocument,
  previous: EditorCameraConfigSnapshot | null,
): EditorCameraConfigSnapshot {
  if (previous !== null && previous.epoch === epoch) {
    return previous;
  }
  return {
    epoch,
    config: getEditorCameraConfigFromDocument(document),
  };
}
