import type { SceneDocument } from "@motionforge/schema";
import { createMotionForgeApp, type MotionForgeApp } from "@motionforge/runtime";
import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Scene } from "three";
import { findDocumentObjectId } from "./find-document-object-id.js";

type MotionForgeSceneProps = {
  document: SceneDocument;
  responsive: boolean;
  onReady?: () => void;
  onError?: (message: string) => void;
};

function readPageScrollProgress(): number {
  if (typeof window === "undefined") {
    return 0;
  }
  const scrollHeight =
    window.document.documentElement.scrollHeight - window.innerHeight;
  if (scrollHeight <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, window.scrollY / scrollHeight));
}

export function MotionForgeScene({
  document: sceneDocument,
  responsive,
  onReady,
  onError,
}: MotionForgeSceneProps) {
  const invalidate = useThree((state) => state.invalidate);
  const gl = useThree((state) => state.gl);
  const size = useThree((state) => state.size);
  const setFrameloop = useThree((state) => state.setFrameloop);
  const invalidateRef = useRef(invalidate);
  invalidateRef.current = invalidate;
  const requestInvalidate = useCallback((): void => {
    const invoke = invalidateRef.current;
    if (typeof invoke === "function") {
      invoke();
    }
  }, []);
  const appRef = useRef<MotionForgeApp | null>(null);
  const [sceneGraph, setSceneGraph] = useState<Scene | null>(null);

  useEffect(() => {
    const app = createMotionForgeApp({
      loadRapier: () =>
        import("@dimforge/rapier3d-compat").then((module) => module.default),
      getScrollProgress: readPageScrollProgress,
      onError: (errors) => {
        onError?.(
          errors.map((issue) => `${issue.path}: ${issue.message}`).join("\n"),
        );
      },
      onReady: () => {
        setSceneGraph(app.getHandle()?.scene ?? null);
        onReady?.();
        requestInvalidate();
      },
    });
    appRef.current = app;

    void app
      .attachRenderHost({ renderer: gl, invalidate: requestInvalidate })
      .then(() => app.loadDocument(sceneDocument))
      .then((ok) => {
        if (!ok) {
          return;
        }
        setSceneGraph(app.getHandle()?.scene ?? null);
        if (typeof setFrameloop === "function") {
          setFrameloop("always");
        }
        requestInvalidate();
      });

    return () => {
      if (typeof setFrameloop === "function") {
        setFrameloop("demand");
      }
      app.dispose();
      appRef.current = null;
      setSceneGraph(null);
    };
  }, [gl, onError, onReady, requestInvalidate, sceneDocument, setFrameloop]);

  useLayoutEffect(() => {
    if (!responsive) {
      return;
    }
    const width = size.width;
    const height = size.height;
    if (width <= 0 || height <= 0) {
      return;
    }
    appRef.current?.resize(width, height);
    requestInvalidate();
  }, [requestInvalidate, responsive, size.height, size.width]);

  useFrame((_, delta) => {
    appRef.current?.tick(delta, performance.now());
  });

  const dispatchPointer = (
    kind:
      | "pointerEnter"
      | "pointerLeave"
      | "click"
      | "pointerDown"
      | "pointerUp",
    event: ThreeEvent<PointerEvent | MouseEvent>,
  ): void => {
    event.stopPropagation();
    const id = findDocumentObjectId(event.object);
    if (id === null) {
      return;
    }
    appRef.current?.handlePointerEvent(kind, id);
  };

  if (sceneGraph === null) {
    return null;
  }

  return (
    <primitive
      object={sceneGraph}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        dispatchPointer("click", event);
      }}
      onPointerEnter={(event: ThreeEvent<PointerEvent>) => {
        dispatchPointer("pointerEnter", event);
      }}
      onPointerLeave={(event: ThreeEvent<PointerEvent>) => {
        dispatchPointer("pointerLeave", event);
      }}
      onPointerDown={(event: ThreeEvent<PointerEvent>) => {
        dispatchPointer("pointerDown", event);
      }}
      onPointerUp={(event: ThreeEvent<PointerEvent>) => {
        dispatchPointer("pointerUp", event);
      }}
    />
  );
}