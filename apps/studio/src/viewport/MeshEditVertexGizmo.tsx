import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Object3D, Vector3 } from "three";
import type { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { commitInspectorGeometry } from "../actions/inspector-edits";
import { reportSceneActionError } from "../actions/report-scene-action-error";
import { isBufferMeshGeometry } from "../mesh-edit/bake-mesh-geometry";
import { centroidOfVertexIndices } from "../mesh-edit/mesh-edit-vertex-centroid";
import { translateBufferPositionsVertices } from "../mesh-edit/mesh-edit-vertex-move";
import { requestViewportInvalidate } from "../playback/viewport-invalidate-registry";
import { objectIsLocked } from "../scene/object-lock";
import { useMeshEditStore } from "../stores/mesh-edit-store";
import {
  objectIdOfSelection,
  useSelectionStore,
} from "../stores/selection-store";
import { usePlaybackStore } from "../stores/playback-store";
import { isInteractionPreviewActive, useViewportStore } from "../stores/viewport-store";
import { useSceneStore } from "../stores/scene-store";
import { setGizmoPointerActive } from "./gizmo-pointer-guard";
import { findFirstMesh } from "./mesh-edit-geometry";
import { getActiveSceneHandle } from "./scene-bridge-registry";

export function MeshEditVertexGizmo() {
  const { camera, gl, scene, invalidate } = useThree();
  const orbit = useThree((state) => state.controls) as
    | OrbitControls
    | null
    | undefined;
  const controlsRef = useRef<TransformControls | null>(null);
  const proxyRef = useRef<Object3D | null>(null);
  const objectIdRef = useRef<string | null>(null);
  const isDraggingRef = useRef(false);
  const dragBaselinePositionsRef = useRef<number[] | null>(null);
  const dragStartProxyLocalRef = useRef<Vector3 | null>(null);
  const vertexIndicesRef = useRef<readonly number[]>([]);

  useFrame(() => {
    const transformControls = controlsRef.current;
    if (transformControls !== null) {
      transformControls.camera = camera;
    }
  });

  useEffect(() => {
    const transformControls = new TransformControls(camera, gl.domElement);
    const gizmoRoot = transformControls.getHelper();
    const proxy = new Object3D();
    proxy.name = "meshEditVertexGizmoProxy";
    controlsRef.current = transformControls;
    proxyRef.current = proxy;
    scene.add(gizmoRoot);

    const setOrbitEnabled = (enabled: boolean): void => {
      if (orbit !== null && orbit !== undefined) {
        orbit.enabled = enabled;
      }
    };

    const syncProxyPosition = (): void => {
      const objectId = objectIdRef.current;
      const proxy = proxyRef.current;
      if (objectId === null || proxy === null || proxy.parent === null) {
        return;
      }
      const object = useSceneStore.getState().document.objects[objectId];
      if (object?.type !== "mesh" || !isBufferMeshGeometry(object.geometry)) {
        return;
      }
      const centroid = centroidOfVertexIndices(
        object.geometry.positions,
        vertexIndicesRef.current,
      );
      if (centroid === null) {
        return;
      }
      proxy.position.set(centroid.x, centroid.y, centroid.z);
      proxy.updateMatrixWorld(true);
    };

    const detachGizmo = (): void => {
      transformControls.detach();
      transformControls.enabled = false;
      const proxy = proxyRef.current;
      if (proxy !== null && proxy.parent !== null) {
        proxy.parent.remove(proxy);
      }
      objectIdRef.current = null;
      dragBaselinePositionsRef.current = null;
      dragStartProxyLocalRef.current = null;
      invalidate();
    };

    const syncAttachment = (): void => {
      if (isDraggingRef.current) {
        return;
      }
      const edit = useMeshEditStore.getState();
      const transformMode = useViewportStore.getState().transformMode;
      if (
        !edit.active ||
        edit.selectionMode !== "vertex" ||
        edit.selectedVertexIndices.length === 0 ||
        transformMode !== "translate" ||
        usePlaybackStore.getState().mode !== "editing" ||
        isInteractionPreviewActive()
      ) {
        detachGizmo();
        return;
      }
      const selectedId = objectIdOfSelection(
        useSelectionStore.getState().selection,
      );
      if (selectedId === null || selectedId !== edit.objectId) {
        detachGizmo();
        return;
      }
      const object = useSceneStore.getState().document.objects[selectedId];
      if (object?.type !== "mesh" || objectIsLocked(object)) {
        detachGizmo();
        return;
      }
      if (!isBufferMeshGeometry(object.geometry)) {
        detachGizmo();
        return;
      }
      const root = getActiveSceneHandle()?.objectMap.get(selectedId);
      const mesh = root === undefined ? null : findFirstMesh(root);
      const proxy = proxyRef.current;
      if (mesh === null || proxy === null) {
        detachGizmo();
        return;
      }
      vertexIndicesRef.current = edit.selectedVertexIndices;
      objectIdRef.current = selectedId;
      transformControls.enabled = true;
      transformControls.setMode("translate");
      transformControls.setSpace(useViewportStore.getState().transformSpace);
      if (proxy.parent !== mesh) {
        if (proxy.parent !== null) {
          proxy.parent.remove(proxy);
        }
        mesh.add(proxy);
      }
      syncProxyPosition();
      if (transformControls.object !== proxy) {
        transformControls.attach(proxy);
      }
      invalidate();
    };

    const onDraggingChanged = (event: { value: unknown }): void => {
      const dragging = event.value === true;
      const wasDragging = isDraggingRef.current;
      if (!wasDragging && dragging) {
        const objectId = objectIdRef.current;
        const object =
          objectId === null
            ? undefined
            : useSceneStore.getState().document.objects[objectId];
        if (object?.type === "mesh" && isBufferMeshGeometry(object.geometry)) {
          dragBaselinePositionsRef.current = [...object.geometry.positions];
          const proxy = proxyRef.current;
          if (proxy !== null) {
            dragStartProxyLocalRef.current = proxy.position.clone();
          }
        }
      }
      isDraggingRef.current = dragging;
      setGizmoPointerActive(dragging);
      setOrbitEnabled(!dragging);
      if (wasDragging && !dragging) {
        dragBaselinePositionsRef.current = null;
        dragStartProxyLocalRef.current = null;
        syncProxyPosition();
        syncAttachment();
      }
    };

    const onObjectChange = (): void => {
      if (!isDraggingRef.current) {
        return;
      }
      const objectId = objectIdRef.current;
      const baseline = dragBaselinePositionsRef.current;
      const dragStart = dragStartProxyLocalRef.current;
      const proxy = proxyRef.current;
      if (
        objectId === null ||
        baseline === null ||
        dragStart === null ||
        proxy === null
      ) {
        return;
      }
      const delta = {
        x: proxy.position.x - dragStart.x,
        y: proxy.position.y - dragStart.y,
        z: proxy.position.z - dragStart.z,
      };
      const nextPositions = translateBufferPositionsVertices(
        baseline,
        vertexIndicesRef.current,
        delta,
      );
      if (nextPositions === null) {
        return;
      }
      const committed = commitInspectorGeometry(objectId, {
        type: "buffer",
        positions: nextPositions,
      });
      reportSceneActionError(committed);
      if (committed.ok) {
        requestViewportInvalidate();
        invalidate();
      }
    };

    transformControls.addEventListener("dragging-changed", onDraggingChanged);
    transformControls.addEventListener("objectChange", onObjectChange);

    const unsubscribeMeshEdit = useMeshEditStore.subscribe(() => {
      syncAttachment();
    });
    const unsubscribeSelection = useSelectionStore.subscribe(() => {
      syncAttachment();
    });
    const unsubscribeViewport = useViewportStore.subscribe((state, prev) => {
      if (
        state.transformMode !== prev.transformMode ||
        state.transformSpace !== prev.transformSpace
      ) {
        syncAttachment();
      }
    });
    const unsubscribeScene = useSceneStore.subscribe((state, prev) => {
      if (state.document !== prev.document && !isDraggingRef.current) {
        syncAttachment();
      }
    });
    const unsubscribePlayback = usePlaybackStore.subscribe(() => {
      syncAttachment();
    });

    syncAttachment();

    return () => {
      unsubscribeMeshEdit();
      unsubscribeSelection();
      unsubscribeViewport();
      unsubscribeScene();
      unsubscribePlayback();
      transformControls.removeEventListener(
        "dragging-changed",
        onDraggingChanged,
      );
      transformControls.removeEventListener("objectChange", onObjectChange);
      transformControls.detach();
      scene.remove(gizmoRoot);
      if (proxy.parent !== null) {
        proxy.parent.remove(proxy);
      }
      transformControls.dispose();
      controlsRef.current = null;
      proxyRef.current = null;
      setGizmoPointerActive(false);
      setOrbitEnabled(true);
    };
  }, [camera, gl, scene, invalidate, orbit]);

  return null;
}