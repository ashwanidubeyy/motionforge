import { Canvas, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo } from "react";
import {
  registerViewportInvalidate,
  unregisterViewportInvalidate,
} from "../playback/viewport-invalidate-registry";
import { useSelectionStore } from "../stores/selection-store";
import { isGizmoPointerActive } from "./gizmo-pointer-guard";
import { EditorTransformControls } from "./EditorTransformControls";
import type { EditorCameraConfig } from "./editor-camera-config";
import { EditorAxes } from "./EditorAxes";
import { EditorCamera } from "./EditorCamera";
import { EditorGrid } from "./EditorGrid";
import { EditorLightHelpers } from "./EditorLightHelpers";
import { readEditorViewportTheme } from "./editor-theme";
import { CanvasGlLifecycle } from "./CanvasGlLifecycle";
import { SceneBridge } from "./SceneBridge";
import { ViewportPresentationSync } from "./ViewportPresentationSync";
import { MeshEditMaterialPreview } from "./MeshEditMaterialPreview";
import { MeshEditOverlay } from "./MeshEditOverlay";
import { MeshEditVertexGizmo } from "./MeshEditVertexGizmo";
import { SelectionHighlight } from "./SelectionHighlight";
import { InteractionRuntimeBridge } from "./InteractionRuntimeBridge";

type ViewportCanvasProps = {
  cameraConfig: EditorCameraConfig;
  cameraRigKey: string;
  backgroundColor: string;
  onContextLost: () => void;
  onContextRestored: () => void;
};

function InvalidateBridge() {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    registerViewportInvalidate(invalidate);
    return () => {
      unregisterViewportInvalidate(invalidate);
    };
  }, [invalidate]);
  return null;
}

export function ViewportCanvas({
  cameraConfig,
  cameraRigKey,
  backgroundColor,
  onContextLost,
  onContextRestored,
}: ViewportCanvasProps) {
  const gridTheme = useMemo(() => readEditorViewportTheme(), []);

  const handlePointerMissed = useCallback(() => {
    if (isGizmoPointerActive()) {
      return;
    }
    if (useSelectionStore.getState().selection !== null) {
      useSelectionStore.getState().clear();
    }
  }, []);

  return (
    <Canvas
      className="absolute inset-0 touch-none"
      frameloop="demand"
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onPointerMissed={handlePointerMissed}
      onCreated={({ gl }) => {
        gl.setClearColor(backgroundColor);
      }}
    >
      <CanvasGlLifecycle
        onContextLost={onContextLost}
        onContextRestored={onContextRestored}
      />
      <color attach="background" args={[backgroundColor]} />
      <EditorCamera key={cameraRigKey} config={cameraConfig} />
      <InvalidateBridge />
      <SceneBridge />
      <ViewportPresentationSync />
      <InteractionRuntimeBridge />
      <EditorLightHelpers />
      <SelectionHighlight />
      <MeshEditMaterialPreview />
      <MeshEditOverlay />
      <MeshEditVertexGizmo />
      <EditorTransformControls />
      <EditorGrid theme={gridTheme} />
      <EditorAxes />
    </Canvas>
  );
}
