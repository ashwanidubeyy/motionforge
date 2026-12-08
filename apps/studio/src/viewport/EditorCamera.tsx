import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import { memo } from "react";
import type { EditorCameraConfig } from "./editor-camera-config";

type EditorCameraProps = {
  config: EditorCameraConfig;
};

// Editor camera: viewport navigation only. It is NOT the scene document camera (M1.13+ sync).
export const EditorCamera = memo(function EditorCamera({
  config,
}: EditorCameraProps) {
  return (
    <>
      <PerspectiveCamera
        makeDefault
        fov={config.fov}
        near={config.near}
        far={config.far}
        position={config.position}
      />
      <OrbitControls makeDefault target={config.target} enableDamping={false} />
    </>
  );
});
