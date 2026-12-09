import type { MotionForgeAppError } from "@motionforge/runtime";
import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { SceneDocument } from "@motionforge/schema";
import {
  MOTION_CANVAS_ROOT_ATTR,
  motionCanvasGlStyle,
  motionCanvasRootStyle,
} from "./motion-canvas-layout.js";
import { MotionForgeScene } from "./MotionForgeScene.js";
import { loadSceneDocument, type SceneInput } from "./load-scene-document.js";

export type MotionCanvasProps = {
  scene: SceneInput;
  responsive?: boolean;
  className?: string;
  onReady?: () => void;
  onError?: (errors: MotionForgeAppError[]) => void;
};

function mapErrorMessage(errors: MotionForgeAppError[]): string {
  return errors.map((issue) => `${issue.path}: ${issue.message}`).join("\n");
}

type MotionCanvasRootProps = {
  responsive: boolean;
  className?: string;
  children?: ReactNode;
  busy?: boolean;
  alert?: boolean;
};

function MotionCanvasRoot({
  responsive,
  className,
  children,
  busy,
  alert,
}: MotionCanvasRootProps) {
  return (
    <div
      className={className}
      style={motionCanvasRootStyle(responsive)}
      {...{ [MOTION_CANVAS_ROOT_ATTR]: "" }}
      aria-busy={busy === true ? true : undefined}
      role={alert === true ? "alert" : undefined}
    >
      {children}
    </div>
  );
}

export function MotionCanvas({
  scene,
  responsive = true,
  className,
  onReady,
  onError,
}: MotionCanvasProps) {
  const [document, setDocument] = useState<SceneDocument | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const sceneKey = useMemo(() => {
    if (typeof scene === "string") {
      return scene;
    }
    if (scene instanceof URL) {
      return scene.toString();
    }
    return scene.metadata.id;
  }, [scene]);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    void loadSceneDocument(scene).then((result) => {
      if (cancelled) {
        return;
      }
      if (!result.ok) {
        setDocument(null);
        setLoadError(mapErrorMessage(result.errors));
        onError?.(result.errors);
        return;
      }
      setDocument(result.document);
    });
    return () => {
      cancelled = true;
    };
  }, [onError, scene]);

  if (loadError !== null) {
    return (
      <MotionCanvasRoot responsive={responsive} className={className} alert>
        {loadError}
      </MotionCanvasRoot>
    );
  }

  if (document === null) {
    return (
      <MotionCanvasRoot responsive={responsive} className={className} busy />
    );
  }

  return (
    <MotionCanvasRoot responsive={responsive} className={className}>
      <Canvas
        style={motionCanvasGlStyle(responsive)}
        frameloop="demand"
        dpr={responsive ? [1, 2] : 1}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <MotionForgeScene
          key={sceneKey}
          document={document}
          responsive={responsive}
          onReady={onReady}
          onError={(message) => {
            onError?.([{ path: "motion", message }]);
          }}
        />
      </Canvas>
    </MotionCanvasRoot>
  );
}