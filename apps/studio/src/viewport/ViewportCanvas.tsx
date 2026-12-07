import { Canvas } from "@react-three/fiber";
import { useMemo } from "react";
import type { EditorCameraConfig } from "./editor-camera-config";
import { EditorAxes } from "./EditorAxes";
import { EditorCamera } from "./EditorCamera";
import { EditorGrid } from "./EditorGrid";
import { readEditorViewportTheme } from "./editor-theme";
import { CanvasGlLifecycle } from "./CanvasGlLifecycle";
import { TemporaryLights } from "./TemporaryLights";

type ViewportCanvasProps = {
  cameraConfig: EditorCameraConfig;
  onContextLost: () => void;
  onContextRestored: () => void;
};

export function ViewportCanvas({
  cameraConfig,
  onContextLost,
  onContextRestored,
}: ViewportCanvasProps) {
  const gridTheme = useMemo(() => readEditorViewportTheme(), []);

  return (
    <Canvas
      className="absolute inset-0 touch-none"
      frameloop="demand"
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.setClearColor(cameraConfig.backgroundColor);
      }}
    >
      <CanvasGlLifecycle
        onContextLost={onContextLost}
        onContextRestored={onContextRestored}
      />
      <color attach="background" args={[cameraConfig.backgroundColor]} />
      <EditorCamera config={cameraConfig} />
      <EditorGrid theme={gridTheme} />
      <EditorAxes />
      <TemporaryLights />
    </Canvas>
  );
}