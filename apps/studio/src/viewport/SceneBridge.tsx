import { buildScene, type SceneHandle } from "@motionforge/runtime";
import { type ThreeEvent, useThree } from "@react-three/fiber";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Color, type Scene } from "three";
import type { SceneDocument } from "@motionforge/schema";
import { useSelectionStore } from "../stores/selection-store";
import { useSceneStore } from "../stores/scene-store";
import { findDocumentObjectId } from "./find-document-object-id";
import { isGizmoPointerActive } from "./gizmo-pointer-guard";
import { planDocumentSync } from "./scene-bridge-document-sync";
import { SceneHandleLifecycleOwner } from "./scene-handle-lifecycle";
import { handleMatchesDocument } from "./scene-bridge-sync";
import { applyOperations } from "./scene-sync/apply-operations";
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
  const lifecycle = useMemo(() => new SceneHandleLifecycleOwner(), []);

  const [bridge, setBridge] = useState<BridgeState>(() =>
    buildBridgeState(useSceneStore.getState().document),
  );
  const handleRef = useRef<SceneHandle | null>(null);

  const syncedDocumentRef = useRef<SceneDocument | null>(
    useSceneStore.getState().document,
  );
  const editorCameraEpochRef = useRef(
    useSceneStore.getState().editorCameraEpoch,
  );

  const commitRebuild = useCallback(
    (document: SceneDocument): void => {
      const rebuilt = buildBridgeState(document);
      syncedDocumentRef.current = document;
      handleRef.current = rebuilt.handle;
      lifecycle.installForCleanup(rebuilt.handle);
      syncRootSceneBackground(
        rootSceneRef.current,
        document.settings.backgroundColor,
      );
      setBridge(rebuilt);
      invalidateRef.current();
    },
    [lifecycle],
  );

  const commitPatch = useCallback(
    (
      document: SceneDocument,
      operations: Parameters<typeof applyOperations>[1],
    ): void => {
      let handle = handleRef.current;
      if (handle !== null && handleMatchesDocument(handle, document)) {
        syncedDocumentRef.current = document;
        invalidateRef.current();
        return;
      }
      if (handle === null) {
        const built = buildBridgeState(document);
        handle = built.handle;
        handleRef.current = handle;
        syncedDocumentRef.current = document;
        lifecycle.installForCleanup(handle);
        syncRootSceneBackground(
          rootSceneRef.current,
          document.settings.backgroundColor,
        );
        setBridge(built);
        invalidateRef.current();
        return;
      }
      const nextHandle = applyOperations(handle, operations, {
        document,
        rebuild: rebuildHandle,
      });
      handleRef.current = nextHandle;
      syncedDocumentRef.current = document;
      lifecycle.installForCleanup(nextHandle);
      syncRootSceneBackground(
        rootSceneRef.current,
        document.settings.backgroundColor,
      );
      setBridge({ handle: nextHandle, scene: nextHandle.scene });
      invalidateRef.current();
    },
    [lifecycle],
  );

  useEffect(() => {
    invalidateRef.current = invalidate;
    rootSceneRef.current = rootScene;
  }, [invalidate, rootScene]);

  useEffect(() => {
    handleRef.current = bridge.handle;
  }, [bridge.handle]);

  const viewportObjectCount = bridge.handle?.objectMap.size ?? 0;

  useLayoutEffect(() => {
    if (bridge.handle !== null) {
      invalidate();
    }
  }, [bridge.handle, viewportObjectCount, invalidate]);

  useEffect(() => {
    lifecycle.installForCleanup(bridge.handle);
    // Do not dispose on cleanup: React StrictMode remounts with the same useState
    // handle reference; disposing here leaves an empty viewport while the store is fine.
  }, [bridge.handle, lifecycle]);

  useEffect(() => {
    setActiveSceneHandle(bridge.handle);
    return () => {
      setActiveSceneHandle(null);
    };
  }, [bridge.handle]);

  useEffect(() => {
    handleRef.current = bridge.handle;
    syncedDocumentRef.current = useSceneStore.getState().document;
    editorCameraEpochRef.current = useSceneStore.getState().editorCameraEpoch;

    const unsubscribe = useSceneStore.subscribe((state) => {
      const plan = planDocumentSync({
        syncedDocument: syncedDocumentRef.current,
        nextDocument: state.document,
        editorCameraEpoch: state.editorCameraEpoch,
        previousEpoch: editorCameraEpochRef.current,
        handle: handleRef.current,
        deferWhileGizmoPointer: isGizmoPointerActive(),
      });

      if (plan.kind === "skip") {
        return;
      }

      if (plan.kind === "advance-synced") {
        syncedDocumentRef.current = plan.syncedDocument;
        return;
      }

      if (plan.kind === "epoch-rebuild") {
        editorCameraEpochRef.current = state.editorCameraEpoch;
        commitRebuild(plan.document);
        return;
      }

      if (plan.kind === "rebuild") {
        commitRebuild(plan.document);
        return;
      }

      commitPatch(plan.document, plan.operations);
    });

    return () => {
      unsubscribe();
    };
  }, [commitPatch, commitRebuild, lifecycle]);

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