import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { memo, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import type { EditorCameraConfig } from "./editor-camera-config";

type EditorCameraProps = {
  config: EditorCameraConfig;
};

function controlsKey(config: EditorCameraConfig): string {
  return [
    config.fov,
    config.near,
    config.far,
    ...config.position,
    ...config.target,
  ].join(",");
}

// Editor camera: viewport navigation only. It is NOT the scene document camera (M1.13+ sync).
export const EditorCamera = memo(function EditorCamera({
  config,
}: EditorCameraProps) {
  const invalidate = useThree((state) => state.invalidate);
  const camera = useThree((state) => state.camera);
  const orbitKey = useMemo(() => controlsKey(config), [config]);

  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) {
      return;
    }
    camera.fov = config.fov;
    camera.near = config.near;
    camera.far = config.far;
    camera.position.set(
      config.position[0],
      config.position[1],
      config.position[2],
    );
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, config, invalidate]);

  return (
    <>
      <PerspectiveCamera makeDefault />
      <OrbitControls
        key={orbitKey}
        makeDefault
        target={config.target}
        enableDamping={false}
      />
    </>
  );
});