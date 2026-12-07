import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Object3D, Object3DEventMap } from "three";
import type { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { useSceneStore } from "../stores/scene-store";
import { useSelectionStore } from "../stores/selection-store";
import { useViewportStore, type TransformGizmoMode } from "../stores/viewport-store";
import { useViewportFeedbackStore } from "../stores/viewport-feedback-store";
import { handleTransformDragEnd } from "../transform/transform-commit-guard";
import { getActiveSceneHandle } from "./scene-bridge-registry";
import { setGizmoPointerActive } from "./gizmo-pointer-guard";
import { readLocalTransformFromObject3D } from "./object-transform-io";
import {
  rebuildSelectionOutline,
  refreshSelectionOutline,
} from "./selection-outline-registry";
import { sanitizeObject3DTransformForDrag } from "./transform-drag-sanitize";

function modeToControlsMode(mode: TransformGizmoMode): "translate" | "rotate" | "scale" {
  return mode;
}

export function EditorTransformControls() {
  const { camera, gl, scene, invalidate } = useThree();
  const orbit = useThree(
    (state) => state.controls,
  ) as OrbitControls | null | undefined;
  const controlsRef = useRef<TransformControls | null>(null);
  const attachedIdRef = useRef<string | null>(null);

  useEffect(() => {
    const transformControls = new TransformControls(camera, gl.domElement);
    controlsRef.current = transformControls;
    scene.add(transformControls as unknown as Object3D<Object3DEventMap>);

    const setOrbitEnabled = (enabled: boolean): void => {
      if (orbit !== null && orbit !== undefined) {
        orbit.enabled = enabled;
      }
    };

    const onDraggingChanged = (event: { value: unknown }): void => {
      const dragging = event.value === true;
      setGizmoPointerActive(dragging);
      setOrbitEnabled(!dragging);
    };

    const onObjectChange = (): void => {
      const attached = transformControls.object;
      if (attached !== null) {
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
      const objectId = attachedIdRef.current;
      const attached = transformControls.object;
      if (objectId === null || attached === null) {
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

    transformControls.addEventListener("dragging-changed", onDraggingChanged);
    transformControls.addEventListener("objectChange", onObjectChange);
    transformControls.addEventListener("mouseDown", onMouseDown);
    transformControls.addEventListener("mouseUp", onMouseUp);

    const syncAttachment = (): void => {
      const selectedId = useSelectionStore.getState().selectedObjectId;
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
        sanitizeObject3DTransformForDrag(object);
        transformControls.attach(object);
        attachedIdRef.current = selectedId;
      }
      invalidate();
    };

    const unsubscribeSelection = useSelectionStore.subscribe((state, prev) => {
      if (state.selectedObjectId !== prev.selectedObjectId) {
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

    syncAttachment();

    return () => {
      unsubscribeSelection();
      unsubscribeMode();
      unsubscribeDocument();
      transformControls.removeEventListener("dragging-changed", onDraggingChanged);
      transformControls.removeEventListener("objectChange", onObjectChange);
      transformControls.removeEventListener("mouseDown", onMouseDown);
      transformControls.removeEventListener("mouseUp", onMouseUp);
      transformControls.detach();
      scene.remove(transformControls as unknown as Object3D<Object3DEventMap>);
      transformControls.dispose();
      controlsRef.current = null;
      attachedIdRef.current = null;
      setGizmoPointerActive(false);
      setOrbitEnabled(true);
    };
  }, [camera, gl, scene, invalidate, orbit]);

  return null;
}