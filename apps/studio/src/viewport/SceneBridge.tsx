import { buildScene, type SceneHandle } from "@motionforge/runtime";
import { type ThreeEvent, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState } from "react";
import { Color, type Scene } from "three";
import type { SceneDocument } from "@motionforge/schema";
import { useSelectionStore } from "../stores/selection-store";
import { useSceneStore } from "../stores/scene-store";
import { findDocumentObjectId } from "./find-document-object-id";
import { isGizmoPointerActive } from "./gizmo-pointer-guard";
import { operationsAreTransformOnly } from "./scene-bridge-sync";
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

function rebuildHandle(document: SceneDocument): SceneHandle {
  const built = buildScene(document);
  if (!built.ok) {
    throw new Error(
      built.errors.map((issue) => `${issue.path}: ${issue.message}`).join("\n"),
    );
  }
  return built.data;
}

function buildBridgeState(document: SceneDocument): BridgeState {
  const built = buildScene(document);
  if (!built.ok) {
    return { scene: null, handle: null };
  }
  return { scene: built.data.scene, handle: built.data };
}

// Document scene mounts here; editor grid/axes stay outside this graph.
export function SceneBridge() {
  const invalidate = useThree((state) => state.invalidate);
  const rootScene = useThree((state) => state.scene);
  const invalidateRef = useRef(invalidate);
  const rootSceneRef = useRef(rootScene);

  const [bridge, setBridge] = useState<BridgeState>(() =>
    buildBridgeState(useSceneStore.getState().document),
  );
  const handleForCleanup = useRef<SceneHandle | null>(null);
  const syncedDocumentRef = useRef<SceneDocument | null>(null);
  const editorCameraEpochRef = useRef(
    useSceneStore.getState().editorCameraEpoch,
  );

  const installHandleForCleanup = useCallback((handle: SceneHandle | null): void => {
    if (handleForCleanup.current === handle) {
      return;
    }
    handleForCleanup.current?.dispose();
    handleForCleanup.current = handle;
  }, []);

  const replaceBridgeFromStore = useCallback((): void => {
    const document = useSceneStore.getState().document;
    setBridge((current) => {
      current.handle?.dispose();
      const next = buildBridgeState(document);
      syncedDocumentRef.current = document;
      installHandleForCleanup(next.handle);
      syncRootSceneBackground(rootSceneRef.current, document.settings.backgroundColor);
      invalidateRef.current();
      return next;
    });
  }, [installHandleForCleanup]);

  useEffect(() => {
    invalidateRef.current = invalidate;
    rootSceneRef.current = rootScene;
  }, [invalidate, rootScene]);

  useEffect(() => {
    installHandleForCleanup(bridge.handle);
  }, [bridge.handle, installHandleForCleanup]);

  useEffect(() => {
    setActiveSceneHandle(bridge.handle);
    return () => {
      setActiveSceneHandle(null);
    };
  }, [bridge.handle]);

  useEffect(() => {
    syncedDocumentRef.current = useSceneStore.getState().document;
    editorCameraEpochRef.current = useSceneStore.getState().editorCameraEpoch;

    const unsubscribe = useSceneStore.subscribe((state) => {
      const nextDocument = state.document;
      const syncedDocument = syncedDocumentRef.current;
      const epochChanged =
        state.editorCameraEpoch !== editorCameraEpochRef.current;

      if (epochChanged) {
        editorCameraEpochRef.current = state.editorCameraEpoch;
        replaceBridgeFromStore();
        return;
      }

      if (syncedDocument === null || nextDocument === syncedDocument) {
        return;
      }

      if (isGizmoPointerActive()) {
        return;
      }

      const operations = diffScenes(syncedDocument, nextDocument);

      if (operations.length === 0) {
        syncedDocumentRef.current = nextDocument;
        return;
      }

      if (!operationsAreTransformOnly(operations)) {
        setBridge((current) => {
          current.handle?.dispose();
          const rebuilt = buildBridgeState(nextDocument);
          syncedDocumentRef.current = nextDocument;
          installHandleForCleanup(rebuilt.handle);
          syncRootSceneBackground(
            rootSceneRef.current,
            nextDocument.settings.backgroundColor,
          );
          invalidateRef.current();
          return rebuilt;
        });
        return;
      }

      setBridge((current) => {
        if (current.handle === null) {
          const built = buildBridgeState(nextDocument);
          syncedDocumentRef.current = nextDocument;
          installHandleForCleanup(built.handle);
          syncRootSceneBackground(
            rootSceneRef.current,
            nextDocument.settings.backgroundColor,
          );
          invalidateRef.current();
          return built;
        }

        const nextHandle = applyOperations(current.handle, operations, {
          document: nextDocument,
          rebuild: rebuildHandle,
        });
        syncedDocumentRef.current = nextDocument;
        syncRootSceneBackground(
          rootSceneRef.current,
          nextDocument.settings.backgroundColor,
        );
        invalidateRef.current();
        return { handle: nextHandle, scene: nextHandle.scene };
      });
    });

    return () => {
      unsubscribe();
      handleForCleanup.current?.dispose();
      handleForCleanup.current = null;
      syncedDocumentRef.current = null;
      setActiveSceneHandle(null);
    };
  }, [installHandleForCleanup, replaceBridgeFromStore]);

  const handleSceneClick = useCallback(
    (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      const documentId = findDocumentObjectId(event.object);
      if (documentId === null) {
        return;
      }
      useSelectionStore.getState().select(documentId);
      invalidateRef.current();
    },
    [],
  );

  if (bridge.scene === null) {
    return null;
  }

  return <primitive object={bridge.scene} onClick={handleSceneClick} />;
}