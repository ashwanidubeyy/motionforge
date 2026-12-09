import RAPIER from "@dimforge/rapier3d-compat";
import {
  createSceneRuntimeExtensions,
  type SceneRuntimeExtensions,
} from "@motionforge/runtime";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { studioInteractionPlaybackPort } from "../playback/interaction-playback-port";
import { useSceneStore } from "../stores/scene-store";
import { useViewportStore } from "../stores/viewport-store";
import { getActiveSceneHandle } from "./scene-bridge-registry";
import { readPageScrollProgress } from "./page-scroll-progress";
import { setActiveInteractionRuntime } from "./interaction-runtime-registry";

export function InteractionRuntimeBridge() {
  const mode = useViewportStore((state) => state.viewportMode);
  const invalidate = useThree((state) => state.invalidate);
  const gl = useThree((state) => state.gl);
  const extensionsRef = useRef<SceneRuntimeExtensions | null>(null);
  const documentRef = useRef(useSceneStore.getState().document);

  useEffect(() => {
    if (mode !== "interactionPreview") {
      extensionsRef.current?.dispose();
      extensionsRef.current = null;
      setActiveInteractionRuntime(null);
      return;
    }
    const handle = getActiveSceneHandle();
    if (handle === null) {
      return;
    }
    let cancelled = false;
    const document = useSceneStore.getState().document;
    documentRef.current = document;
    void createSceneRuntimeExtensions({
      document,
      handle,
      playback: studioInteractionPlaybackPort,
      rapier: RAPIER,
      renderer: gl,
      getScrollProgress: readPageScrollProgress,
      onInvalidate: () => {
        invalidate();
      },
    }).then((extensions) => {
      if (cancelled) {
        extensions.dispose();
        return;
      }
      extensionsRef.current = extensions;
      setActiveInteractionRuntime(extensions.interaction);
      handle.addDisposeHook(() => {
        extensions.dispose();
        setActiveInteractionRuntime(null);
      });
      invalidate();
    });
    return () => {
      cancelled = true;
      extensionsRef.current?.dispose();
      extensionsRef.current = null;
      setActiveInteractionRuntime(null);
    };
  }, [gl, invalidate, mode]);

  useEffect(() => {
    const unsubscribe = useSceneStore.subscribe((state) => {
      documentRef.current = state.document;
      const extensions = extensionsRef.current;
      if (extensions !== null) {
        extensions.interaction.updateDocument(state.document);
        extensions.particles.updateDocument(state.document);
      }
    });
    return unsubscribe;
  }, []);

  useFrame((_, delta) => {
    if (mode !== "interactionPreview") {
      return;
    }
    const extensions = extensionsRef.current;
    if (extensions === null) {
      return;
    }
    const now = performance.now() / 1000;
    extensions.step(delta, now);
    invalidate();
  });

  return null;
}