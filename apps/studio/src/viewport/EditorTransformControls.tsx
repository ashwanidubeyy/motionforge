import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { useSceneStore } from "../stores/scene-store";
import {
  objectIdOfSelection,
  selectionIdentityChanged,
  useSelectionStore,
} from "../stores/selection-store";
import {
  useViewportStore,
  type TransformGizmoMode,
} from "../stores/viewport-store";
import { useViewportFeedbackStore } from "../stores/viewport-feedback-store";
import { handleTransformDragEnd } from "../transform/transform-commit-guard";
import { getActiveSceneHandle } from "./scene-bridge-registry";
import { setGizmoPointerActive } from "./gizmo-pointer-guard";
import { readLocalTransformFromObject3D } from "./object-transform-io";
import {
  registerSceneAttachmentSync,
  unregisterSceneAttachmentSync,
} from "./scene-attachment-sync";
import {
  rebuildSelectionOutline,
  refreshSelectionOutline,
} from "./selection-outline-registry";
import { sanitizeObject3DTransformForDrag } from "./transform-drag-sanitize";

function modeToControlsMode(
  mode: TransformGizmoMode,
): "translate" | "rotate" | "scale" {
  return mode;
}

export function EditorTransformControls() {
  const { camera, gl, scene, invalidate } = useThree();
  const orbit = useThree((state) => state.controls) as
    OrbitControls | null | undefined;
  const controlsRef = useRef<TransformControls | null>(null);
  const attachedIdRef = useRef<string | null>(null);
  const isDraggingRef = useRef(false);

  useFrame(() => {
    const transformControls = controlsRef.current;
    if (transformControls === null) {
      return;
    }
    transformControls.camera = camera;
  });

  useEffect(() => {
    const transformControls = new TransformControls(camera, gl.domElement);
    const gizmoRoot = transformControls.getHelper();
    controlsRef.current = transformControls;
    scene.add(gizmoRoot);

    const setOrbitEnabled = (enabled: boolean): void => {
      if (orbit !== null && orbit !== undefined) {
        orbit.enabled = enabled;
      }
    };

    const commitDragIfNeeded = (): void => {
      const objectId = attachedIdRef.current;
      const attached = transformControls.object;
      if (objectId === null || attached === undefined) {
        return;
      }
      const proposed = readLocalTransformFromObject3D(attached);
      const guardResult = handleTransformDragEnd({
        document: useSceneStore.getState().document,
        objectId,
        object3D: attached,
        proposed,
      });
      if (guardResult.kind === "reverted") {
        useViewportFeedbackStore.getState().showMessage(guardResult.message);
        sanitizeObject3DTransformForDrag(attached);
        rebuildSelectionOutline();
      }
      invalidate();
    };

    const onDraggingChanged = (event: { value: unknown }): void => {
      const dragging = event.value === true;
      const wasDragging = isDraggingRef.current;
      isDraggingRef.current = dragging;
      setGizmoPointerActive(dragging);
      setOrbitEnabled(!dragging);
      if (wasDragging && !dragging) {
        commitDragIfNeeded();
      }
    };

    const onObjectChange = (): void => {
      const attached = transformControls.object;
      if (attached !== null && isDraggingRef.current) {
        sanitizeObject3DTransformForDrag(attached);
      }
      refreshSelectionOutline();
      invalidate();
    };

    const onMouseDown = (): void => {
      setGizmoPointerActive(true);
      setOrbitEnabled(false);
    };

    const onMouseUp = (): void => {
      setGizmoPointerActive(false);
      setOrbitEnabled(true);
    };

    transformControls.addEventListener("dragging-changed", onDraggingChanged);
    transformControls.addEventListener("objectChange", onObjectChange);
    transformControls.addEventListener("mouseDown", onMouseDown);
    transformControls.addEventListener("mouseUp", onMouseUp);

    const syncAttachment = (): void => {
      const selectedId = objectIdOfSelection(
        useSelectionStore.getState().selection,
      );
      const mode = useViewportStore.getState().transformMode;
      transformControls.setMode(modeToControlsMode(mode));
      if (selectedId === null) {
        transformControls.detach();
        attachedIdRef.current = null;
        invalidate();
        return;
      }
      const object = getActiveSceneHandle()?.objectMap.get(selectedId);
      if (object === undefined) {
        transformControls.detach();
        attachedIdRef.current = null;
        invalidate();
        return;
      }
      const needsAttach =
        attachedIdRef.current !== selectedId ||
        transformControls.object !== object;
      if (needsAttach) {
        transformControls.attach(object);
        attachedIdRef.current = selectedId;
      }
      invalidate();
    };

    const unsubscribeSelection = useSelectionStore.subscribe((state, prev) => {
      if (selectionIdentityChanged(state.selection, prev.selection)) {
        syncAttachment();
      }
    });

    const unsubscribeMode = useViewportStore.subscribe((state, prev) => {
      if (state.transformMode !== prev.transformMode) {
        transformControls.setMode(modeToControlsMode(state.transformMode));
        invalidate();
      }
    });

    const unsubscribeDocument = useSceneStore.subscribe((state, prev) => {
      if (state.document !== prev.document) {
        syncAttachment();
      }
    });

    registerSceneAttachmentSync(syncAttachment);
    syncAttachment();

    return () => {
      unregisterSceneAttachmentSync();
      unsubscribeSelection();
      unsubscribeMode();
      unsubscribeDocument();
      transformControls.removeEventListener(
        "dragging-changed",
        onDraggingChanged,
      );
      transformControls.removeEventListener("objectChange", onObjectChange);
      transformControls.removeEventListener("mouseDown", onMouseDown);
      transformControls.removeEventListener("mouseUp", onMouseUp);
      transformControls.detach();
      scene.remove(gizmoRoot);
      transformControls.dispose();
      controlsRef.current = null;
      attachedIdRef.current = null;
      setGizmoPointerActive(false);
      setOrbitEnabled(true);
    };
  }, [camera, gl, scene, invalidate, orbit]);

  return null;
}
