import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Euler, Object3D, Vector3 } from "three";
import { Object3D as Object3DCtor, Vector3 as Vector3Ctor } from "three";
import type { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import {
  applyHelperScale,
  applyPositionToObject3D,
  handleLightIntensityScaleDragEnd,
  handleLightPositionDragEnd,
} from "../transform/light-position-commit";
import { usePlaybackStore } from "../stores/playback-store";
import { useSceneStore } from "../stores/scene-store";
import {
  objectIdOfSelection,
  positionedLightIdOfSelection,
  selectionIdentityChanged,
  useSelectionStore,
} from "../stores/selection-store";
import {
  findEditorLightHelperMesh,
} from "./editor-light-helpers";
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
  registerTransformControlsDetach,
  unregisterSceneAttachmentSync,
} from "./scene-attachment-sync";
import {
  rebuildSelectionOutline,
  refreshSelectionOutline,
} from "./selection-outline-registry";
import { sanitizeObject3DTransformForDrag } from "./transform-drag-sanitize";
import { objectIsLocked } from "../scene/object-lock";
import { useMeshEditStore } from "../stores/mesh-edit-store";
import {
  applyPivotProxyTranslationToObject,
  objectHasPivotOffset,
  pivotOffsetVector,
  syncPivotProxyWithObject,
} from "./pivot-transform";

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
  const attachedObjectIdRef = useRef<string | null>(null);
  const attachedLightIdRef = useRef<string | null>(null);
  const lightHelperRotationRef = useRef<Euler | null>(null);
  const lightHelperScaleRef = useRef<Vector3 | null>(null);
  const lightHelperPositionRef = useRef<Vector3 | null>(null);
  const lightBaselineIntensityRef = useRef<number>(1);
  const lightGizmoModeRef = useRef<"translate" | "scale" | null>(null);
  const isDraggingRef = useRef(false);
  const pivotProxyRef = useRef<Object3D | null>(null);
  const pivotLocalRef = useRef<Vector3>(new Vector3Ctor());
  const pivotGizmoActiveRef = useRef(false);

  const clearAttachmentRefs = (): void => {
    attachedObjectIdRef.current = null;
    attachedLightIdRef.current = null;
    lightHelperRotationRef.current = null;
    lightHelperScaleRef.current = null;
    lightHelperPositionRef.current = null;
    lightBaselineIntensityRef.current = 1;
    lightGizmoModeRef.current = null;
  };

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
    const pivotProxy = new Object3DCtor();
    pivotProxy.name = "editorPivotProxy";
    scene.add(pivotProxy);
    pivotProxyRef.current = pivotProxy;
    controlsRef.current = transformControls;
    scene.add(gizmoRoot);

    const setOrbitEnabled = (enabled: boolean): void => {
      if (orbit !== null && orbit !== undefined) {
        orbit.enabled = enabled;
      }
    };

    const lockLightHelperDuringDrag = (
      attached: import("three").Object3D,
    ): void => {
      const rotation = lightHelperRotationRef.current;
      const position = lightHelperPositionRef.current;
      const scale = lightHelperScaleRef.current;
      const mode = lightGizmoModeRef.current;
      if (rotation !== null) {
        attached.rotation.copy(rotation);
      }
      if (mode === "translate") {
        if (scale !== null) {
          attached.scale.copy(scale);
        }
      } else if (mode === "scale") {
        if (position !== null) {
          attached.position.copy(position);
        }
        sanitizeObject3DTransformForDrag(attached);
      }
      attached.updateMatrix();
      attached.updateMatrixWorld(true);
    };

    const commitDragIfNeeded = (): void => {
      const attached = transformControls.object;
      if (attached === undefined) {
        return;
      }
      const lightId = attachedLightIdRef.current;
      if (lightId !== null) {
        const document = useSceneStore.getState().document;
        const mode = lightGizmoModeRef.current;
        if (mode === "scale") {
          const baselineScale = lightHelperScaleRef.current;
          if (baselineScale === null) {
            invalidate();
            return;
          }
          const guardResult = handleLightIntensityScaleDragEnd({
            document,
            lightId,
            object3D: attached,
            baselineScale,
            baselineIntensity: lightBaselineIntensityRef.current,
          });
          if (guardResult.kind === "reverted") {
            useViewportFeedbackStore.getState().showMessage(guardResult.message);
            applyHelperScale(attached, baselineScale);
            lockLightHelperDuringDrag(attached);
          } else if (guardResult.kind === "no-change") {
            applyHelperScale(attached, baselineScale);
          }
        } else {
          const guardResult = handleLightPositionDragEnd({
            document,
            lightId,
            object3D: attached,
          });
          if (guardResult.kind === "reverted") {
            useViewportFeedbackStore.getState().showMessage(guardResult.message);
            applyPositionToObject3D(attached, guardResult.revertPosition);
            lockLightHelperDuringDrag(attached);
          }
        }
        invalidate();
        return;
      }
      const objectId = attachedObjectIdRef.current;
      if (objectId === null) {
        return;
      }
      const sceneObject =
        getActiveSceneHandle()?.objectMap.get(objectId) ?? attached;
      const proposed = readLocalTransformFromObject3D(sceneObject);
      const guardResult = handleTransformDragEnd({
        document: useSceneStore.getState().document,
        objectId,
        object3D: sceneObject,
        proposed,
      });
      if (guardResult.kind === "reverted") {
        useViewportFeedbackStore.getState().showMessage(guardResult.message);
        sanitizeObject3DTransformForDrag(sceneObject);
        rebuildSelectionOutline();
      }
      invalidate();
    };

    const captureLightScaleBaseline = (): void => {
      const lightId = attachedLightIdRef.current;
      const attached = transformControls.object;
      if (
        lightId === null ||
        attached === undefined ||
        lightGizmoModeRef.current !== "scale"
      ) {
        return;
      }
      const light = useSceneStore.getState().document.lights[lightId];
      if (light === undefined) {
        return;
      }
      lightHelperScaleRef.current = attached.scale.clone();
      lightBaselineIntensityRef.current = light.intensity;
      lightHelperPositionRef.current = attached.position.clone();
    };

    const onDraggingChanged = (event: { value: unknown }): void => {
      const dragging = event.value === true;
      const wasDragging = isDraggingRef.current;
      if (!wasDragging && dragging) {
        captureLightScaleBaseline();
      }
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
        if (attachedLightIdRef.current !== null) {
          lockLightHelperDuringDrag(attached);
        } else if (pivotGizmoActiveRef.current) {
          const objectId = attachedObjectIdRef.current;
          const sceneObject =
            objectId === null
              ? undefined
              : getActiveSceneHandle()?.objectMap.get(objectId);
          if (sceneObject !== undefined && pivotProxyRef.current !== null) {
            applyPivotProxyTranslationToObject(
              sceneObject,
              pivotLocalRef.current,
              pivotProxyRef.current,
            );
            sanitizeObject3DTransformForDrag(sceneObject);
          }
        } else {
          sanitizeObject3DTransformForDrag(attached);
        }
      }
      if (attachedObjectIdRef.current !== null) {
        refreshSelectionOutline();
      }
      invalidate();
    };

    const onMouseDown = (): void => {
      if (!isDraggingRef.current) {
        setGizmoPointerActive(true);
      }
      setOrbitEnabled(false);
    };

    const onMouseUp = (): void => {
      if (!isDraggingRef.current) {
        setGizmoPointerActive(false);
      }
      setOrbitEnabled(true);
    };

    transformControls.addEventListener("dragging-changed", onDraggingChanged);
    transformControls.addEventListener("objectChange", onObjectChange);
    transformControls.addEventListener("mouseDown", onMouseDown);
    transformControls.addEventListener("mouseUp", onMouseUp);

    const syncAttachment = (): void => {
      if (
        useMeshEditStore.getState().active ||
        usePlaybackStore.getState().mode !== "editing" ||
        useViewportStore.getState().viewportMode === "interactionPreview"
      ) {
        transformControls.detach();
        transformControls.enabled = false;
        clearAttachmentRefs();
        invalidate();
        return;
      }
      transformControls.enabled = true;
      const selection = useSelectionStore.getState().selection;
      const selectedObjectId = objectIdOfSelection(selection);
      const selectedLightId = positionedLightIdOfSelection(selection);
      const mode = useViewportStore.getState().transformMode;

      if (selectedLightId !== null) {
        const document = useSceneStore.getState().document;
        const light = document.lights[selectedLightId];
        if (light === undefined || !("position" in light)) {
          transformControls.detach();
          clearAttachmentRefs();
          invalidate();
          return;
        }
        const helper = findEditorLightHelperMesh(scene, selectedLightId);
        if (helper === undefined || helper.parent === null) {
          transformControls.detach();
          clearAttachmentRefs();
          invalidate();
          return;
        }
        const lightGizmoMode: "translate" | "scale" =
          mode === "scale" ? "scale" : "translate";
        const gizmoModeChanged = lightGizmoModeRef.current !== lightGizmoMode;
        const needsAttach =
          attachedLightIdRef.current !== selectedLightId ||
          transformControls.object !== helper;
        if (needsAttach) {
          transformControls.attach(helper);
          attachedLightIdRef.current = selectedLightId;
          attachedObjectIdRef.current = null;
        } else if (
          gizmoModeChanged &&
          transformControls.object === helper &&
          helper.parent !== null
        ) {
          transformControls.detach();
          transformControls.attach(helper);
        }
        transformControls.setMode(lightGizmoMode);
        lightGizmoModeRef.current = lightGizmoMode;
        lightHelperRotationRef.current = helper.rotation.clone();
        lightHelperScaleRef.current = helper.scale.clone();
        lightHelperPositionRef.current = helper.position.clone();
        lightBaselineIntensityRef.current = light.intensity;
        invalidate();
        return;
      }

      transformControls.setMode(modeToControlsMode(mode));
      if (selectedObjectId === null) {
        transformControls.detach();
        clearAttachmentRefs();
        invalidate();
        return;
      }
      const documentObject =
        useSceneStore.getState().document.objects[selectedObjectId];
      if (documentObject !== undefined && objectIsLocked(documentObject)) {
        transformControls.detach();
        clearAttachmentRefs();
        invalidate();
        return;
      }
      const object = getActiveSceneHandle()?.objectMap.get(selectedObjectId);
      if (object === undefined) {
        transformControls.detach();
        clearAttachmentRefs();
        pivotGizmoActiveRef.current = false;
        invalidate();
        return;
      }
      const usePivotGizmo =
        documentObject !== undefined &&
        mode === "translate" &&
        objectHasPivotOffset(documentObject);
      const pivotProxy = pivotProxyRef.current;
      if (usePivotGizmo && pivotProxy !== null) {
        pivotGizmoActiveRef.current = true;
        pivotLocalRef.current = pivotOffsetVector(documentObject);
        if (pivotProxy.parent !== object.parent) {
          if (pivotProxy.parent !== null) {
            pivotProxy.parent.remove(pivotProxy);
          }
          if (object.parent !== null) {
            object.parent.add(pivotProxy);
          } else {
            scene.add(pivotProxy);
          }
        }
        syncPivotProxyWithObject(
          object,
          pivotLocalRef.current,
          pivotProxy,
        );
        const needsAttach =
          attachedObjectIdRef.current !== selectedObjectId ||
          transformControls.object !== pivotProxy;
        if (needsAttach) {
          transformControls.attach(pivotProxy);
          attachedObjectIdRef.current = selectedObjectId;
          attachedLightIdRef.current = null;
          lightHelperRotationRef.current = null;
          lightHelperScaleRef.current = null;
        }
        invalidate();
        return;
      }
      pivotGizmoActiveRef.current = false;
      if (transformControls.object === pivotProxy) {
        transformControls.detach();
      }
      const needsAttach =
        attachedObjectIdRef.current !== selectedObjectId ||
        transformControls.object !== object;
      if (needsAttach) {
        transformControls.attach(object);
        attachedObjectIdRef.current = selectedObjectId;
        attachedLightIdRef.current = null;
        lightHelperRotationRef.current = null;
        lightHelperScaleRef.current = null;
      }
      invalidate();
    };

    const unsubscribeSelection = useSelectionStore.subscribe((state, prev) => {
      if (selectionIdentityChanged(state.selection, prev.selection)) {
        syncAttachment();
      }
    });

    const unsubscribeMode = useViewportStore.subscribe((state, prev) => {
      if (
        state.transformMode !== prev.transformMode ||
        state.transformSpace !== prev.transformSpace
      ) {
        transformControls.setSpace(state.transformSpace);
        syncAttachment();
      }
    });

    const unsubscribePlayback = usePlaybackStore.subscribe(() => {
      syncAttachment();
    });

    let meshEditActive = useMeshEditStore.getState().active;
    let meshEditObjectId = useMeshEditStore.getState().objectId;
    const unsubscribeMeshEdit = useMeshEditStore.subscribe((state) => {
      if (
        state.active === meshEditActive &&
        state.objectId === meshEditObjectId
      ) {
        return;
      }
      meshEditActive = state.active;
      meshEditObjectId = state.objectId;
      syncAttachment();
    });

    const unsubscribeDocument = useSceneStore.subscribe((state, prev) => {
      if (state.document === prev.document) {
        return;
      }
      if (positionedLightIdOfSelection(useSelectionStore.getState().selection)) {
        return;
      }
      const selectedId = objectIdOfSelection(
        useSelectionStore.getState().selection,
      );
      if (selectedId !== null) {
        const prevObject = prev.document.objects[selectedId];
        const nextObject = state.document.objects[selectedId];
        if (prevObject !== undefined && nextObject !== undefined) {
          const prevPivot = prevObject.pivotOffset;
          const nextPivot = nextObject.pivotOffset;
          if (
            prevPivot?.x !== nextPivot?.x ||
            prevPivot?.y !== nextPivot?.y ||
            prevPivot?.z !== nextPivot?.z
          ) {
            syncAttachment();
            return;
          }
        }
      }
      syncAttachment();
    });

    transformControls.setSpace(useViewportStore.getState().transformSpace);

    registerSceneAttachmentSync(syncAttachment);
    registerTransformControlsDetach(() => {
      transformControls.detach();
      clearAttachmentRefs();
      invalidate();
    });
    syncAttachment();

    return () => {
      unregisterSceneAttachmentSync();
      unsubscribeSelection();
      unsubscribeMode();
      unsubscribePlayback();
      unsubscribeMeshEdit();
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
      if (pivotProxy.parent !== null) {
        pivotProxy.parent.remove(pivotProxy);
      }
      scene.remove(pivotProxy);
      pivotProxyRef.current = null;
      pivotGizmoActiveRef.current = false;
      transformControls.dispose();
      controlsRef.current = null;
      clearAttachmentRefs();
      setGizmoPointerActive(false);
      setOrbitEnabled(true);
    };
  }, [camera, gl, scene, invalidate, orbit]);

  return null;
}
