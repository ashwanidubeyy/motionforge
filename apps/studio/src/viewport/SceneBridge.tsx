import {
  buildScene,
  hydrateSceneAssetsForHandle,
  resolveSceneDocumentBaseUrl,
  SceneAssetHydrationController,
  type SceneHandle,
} from "@motionforge/runtime";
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
import { formatSceneErrors } from "../actions/format-scene-errors";
import { UI } from "../constants/ui";
import { useSelectionStore } from "../stores/selection-store";
import { useSceneStore } from "../stores/scene-store";
import { useViewportFeedbackStore } from "../stores/viewport-feedback-store";
import { useMeshEditStore } from "../stores/mesh-edit-store";
import { findDocumentObjectId } from "./find-document-object-id";
import { isGizmoPointerActive } from "./gizmo-pointer-guard";
import { clipPreviewSamplingEnabled } from "../playback/defer-transform-patch-during-preview";
import { schedulePreviewClipAtPlayhead } from "../playback/schedule-preview";
import { planDocumentSync } from "./scene-bridge-document-sync";
import { operationsNeedAssetHydration } from "./scene-bridge-hydration";
import { useHistoryStore } from "../stores/history-store";
import { SceneHandleLifecycleOwner } from "./scene-handle-lifecycle";
import { applyOperations } from "./scene-sync/apply-operations";
import { syncSceneAttachments } from "./scene-attachment-sync";
import { setActiveSceneHandle } from "./scene-bridge-registry";
import { rebuildSelectionOutline } from "./selection-outline-registry";
import {
  restoreUploadedTexturesForDocument,
  studioResolveAssetUri,
} from "../assets/uploaded-texture-registry";
import { getActiveInteractionRuntime } from "./interaction-runtime-registry";
import { isInteractionPreviewActive } from "../stores/viewport-store";
import { EditorShadowReceiver } from "./EditorShadowReceiver";

type BridgeState = {
  scene: Scene | null;
  handle: SceneHandle | null;
};

function syncRootSceneBackground(rootScene: Scene, hexColor: string): void {
  rootScene.background = new Color(hexColor);
}

function publishHandle(handle: SceneHandle): void {
  setActiveSceneHandle(handle);
  syncSceneAttachments();
  rebuildSelectionOutline();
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
  const assetHydration = useMemo(
    () => new SceneAssetHydrationController(),
    [],
  );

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

  const runAssetHydration = useCallback(
    (document: SceneDocument, handle: SceneHandle | null): void => {
      if (handle === null) {
        return;
      }
      assetHydration.cancel();
      restoreUploadedTexturesForDocument(document);
      void hydrateSceneAssetsForHandle(document, handle, {
        baseUrl: resolveSceneDocumentBaseUrl(document),
        resolveAssetUri: (doc, assetId, baseUrl) =>
          studioResolveAssetUri(doc, assetId, baseUrl),
      }).then((result) => {
        if (!result.ok) {
          useViewportFeedbackStore
            .getState()
            .showMessage(
              `${UI.viewport.assetLoadFailed}\n\n${formatSceneErrors(result.errors)}`,
            );
        }
        invalidateRef.current();
      });
    },
    [assetHydration],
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
      if (rebuilt.handle !== null) {
        publishHandle(rebuilt.handle);
        runAssetHydration(document, rebuilt.handle);
      }
      invalidateRef.current();
    },
    [lifecycle, runAssetHydration],
  );

  const commitPatch = useCallback(
    (
      document: SceneDocument,
      operations: Parameters<typeof applyOperations>[1],
    ): void => {
      const handle = handleRef.current;
      if (handle === null) {
        commitRebuild(document);
        return;
      }
      const nextHandle = applyOperations(handle, operations, {
        document,
        rebuild: rebuildHandle,
        onPatchFailure: () => {
          useViewportFeedbackStore
            .getState()
            .showMessage(UI.viewport.patchFailed);
        },
      });
      handleRef.current = nextHandle;
      syncedDocumentRef.current = document;
      lifecycle.installForCleanup(nextHandle);
      syncRootSceneBackground(
        rootSceneRef.current,
        document.settings.backgroundColor,
      );
      if (nextHandle !== handle) {
        setBridge({ handle: nextHandle, scene: nextHandle.scene });
      }
      publishHandle(nextHandle);
      if (operationsNeedAssetHydration(operations)) {
        runAssetHydration(document, nextHandle);
      }
      invalidateRef.current();
    },
    [commitRebuild, lifecycle, runAssetHydration],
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
    // bridge.handle is copied into handleRef by the effect above. This
    // subscription must not depend on bridge.handle: re-running it resets the
    // synced document from the store. Cleanup only unsubscribes. It does not
    // dispose the handle (disposing here left an empty viewport under StrictMode).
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
        const transactionOpen =
          useHistoryStore.getState().history.transaction !== null;
        if (clipPreviewSamplingEnabled() && !transactionOpen) {
          schedulePreviewClipAtPlayhead();
        }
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

      const transactionOpen =
        useHistoryStore.getState().history.transaction !== null;
      const shouldResampleAfterPatch =
        clipPreviewSamplingEnabled() && !transactionOpen;
      commitPatch(plan.document, plan.operations);
      if (shouldResampleAfterPatch) {
        schedulePreviewClipAtPlayhead();
      }
    });

    return () => {
      unsubscribe();
    };
  }, [commitPatch, commitRebuild, lifecycle]);

  const handleSceneClick = useCallback((event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    const documentId = findDocumentObjectId(event.object);
    if (documentId === null) {
      return;
    }
    if (isInteractionPreviewActive()) {
      getActiveInteractionRuntime()?.handlePointerEvent("click", documentId);
      invalidateRef.current();
      return;
    }
    if (useMeshEditStore.getState().active) {
      return;
    }
    const toggle =
      event.nativeEvent.metaKey === true || event.nativeEvent.ctrlKey === true;
    useSelectionStore
      .getState()
      .select({ kind: "object", id: documentId }, { toggle });
    invalidateRef.current();
  }, []);

  const handlePointerEnter = useCallback((event: ThreeEvent<PointerEvent>) => {
    if (!isInteractionPreviewActive()) {
      return;
    }
    const documentId = findDocumentObjectId(event.object);
    if (documentId === null) {
      return;
    }
    getActiveInteractionRuntime()?.handlePointerEvent(
      "pointerEnter",
      documentId,
    );
    invalidateRef.current();
  }, []);

  const handlePointerLeave = useCallback((event: ThreeEvent<PointerEvent>) => {
    if (!isInteractionPreviewActive()) {
      return;
    }
    const documentId = findDocumentObjectId(event.object);
    if (documentId === null) {
      return;
    }
    getActiveInteractionRuntime()?.handlePointerEvent(
      "pointerLeave",
      documentId,
    );
    invalidateRef.current();
  }, []);

  const handlePointerDown = useCallback((event: ThreeEvent<PointerEvent>) => {
    if (!isInteractionPreviewActive()) {
      return;
    }
    const documentId = findDocumentObjectId(event.object);
    if (documentId === null) {
      return;
    }
    getActiveInteractionRuntime()?.handlePointerEvent(
      "pointerDown",
      documentId,
    );
    invalidateRef.current();
  }, []);

  const handlePointerUp = useCallback((event: ThreeEvent<PointerEvent>) => {
    if (!isInteractionPreviewActive()) {
      return;
    }
    const documentId = findDocumentObjectId(event.object);
    if (documentId === null) {
      return;
    }
    getActiveInteractionRuntime()?.handlePointerEvent(
      "pointerUp",
      documentId,
    );
    invalidateRef.current();
  }, []);

  if (bridge.scene === null) {
    return null;
  }

  return (
    <>
      <primitive
        object={bridge.scene}
        onClick={handleSceneClick}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      />
      <EditorShadowReceiver scene={bridge.scene} />
    </>
  );
}
