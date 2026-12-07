import { buildScene, type SceneHandle } from "@motionforge/runtime";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { Color, type Scene } from "three";
import { useSceneStore } from "../stores/scene-store";
import { applyOperations } from "./scene-sync/apply-operations";
import { diffScenes } from "./scene-sync/diff-scenes";
import { setActiveSceneHandle } from "./scene-bridge-registry";

type BridgeState = {
  scene: Scene | null;
  handle: SceneHandle | null;
};

function syncRootSceneBackground(rootScene: Scene, hexColor: string): void {
  rootScene.background = new Color(hexColor);
}

function rebuildHandle(document: Parameters<typeof buildScene>[0]): SceneHandle {
  const built = buildScene(document);
  if (!built.ok) {
    throw new Error(
      built.errors.map((issue) => `${issue.path}: ${issue.message}`).join("\n"),
    );
  }
  return built.data;
}

function createInitialBridgeState(): BridgeState {
  const built = buildScene(useSceneStore.getState().document);
  if (!built.ok) {
    return { scene: null, handle: null };
  }
  return { scene: built.data.scene, handle: built.data };
}

// Document scene mounts here; editor grid/axes stay outside this graph.
export function SceneBridge() {
  const invalidate = useThree((state) => state.invalidate);
  const rootScene = useThree((state) => state.scene);
  const [bridge, setBridge] = useState<BridgeState>(createInitialBridgeState);
  const handleForCleanup = useRef<SceneHandle | null>(bridge.handle);

  useEffect(() => {
    handleForCleanup.current = bridge.handle;
    setActiveSceneHandle(bridge.handle);
    return () => {
      setActiveSceneHandle(null);
    };
  }, [bridge.handle]);

  useEffect(() => {
    syncRootSceneBackground(
      rootScene,
      useSceneStore.getState().document.settings.backgroundColor,
    );

    let previousDocument = useSceneStore.getState().document;

    const unsubscribe = useSceneStore.subscribe((state) => {
      const nextDocument = state.document;
      if (nextDocument === previousDocument) {
        return;
      }

      const operations = diffScenes(previousDocument, nextDocument);
      if (operations.length > 0) {
        setBridge((current) => {
          if (current.handle === null) {
            return current;
          }
          const rebuilt = applyOperations(current.handle, operations, {
            document: nextDocument,
            rebuild: rebuildHandle,
          });
          syncRootSceneBackground(
            rootScene,
            nextDocument.settings.backgroundColor,
          );
          invalidate();
          if (rebuilt === current.handle) {
            return current;
          }
          return { handle: rebuilt, scene: rebuilt.scene };
        });
      }
      previousDocument = nextDocument;
    });

    return () => {
      unsubscribe();
      handleForCleanup.current?.dispose();
      handleForCleanup.current = null;
      setActiveSceneHandle(null);
    };
  }, [invalidate, rootScene]);

  if (bridge.scene === null) {
    return null;
  }

  return <primitive object={bridge.scene} />;
}