import { type ThreeEvent, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import { Group } from "three";
import {
  selectionIdentityChanged,
  useSelectionStore,
} from "../stores/selection-store";
import { useSceneStore } from "../stores/scene-store";
import {
  EDITOR_LIGHT_HELPER_ROOT_NAME,
  EDITOR_ONLY_USER_DATA_KEY,
  disposeEditorLightHelperGroup,
  editorLightHelperDisplayScale,
  fillEditorLightHelperGroup,
  lightSelectionFromObject,
} from "./editor-light-helpers";
import { isGizmoPointerActive } from "./gizmo-pointer-guard";
import {
  detachTransformControls,
  syncSceneAttachments,
} from "./scene-attachment-sync";

export function EditorLightHelpers() {
  const invalidate = useThree((state) => state.invalidate);
  const groupRef = useRef<Group>(null);
  const lights = useSceneStore((state) => state.document.lights);

  useLayoutEffect(() => {
    const group = groupRef.current;
    if (group === null) {
      return;
    }
    if (isGizmoPointerActive()) {
      return;
    }
    detachTransformControls();
    fillEditorLightHelperGroup(group, lights);
    syncSceneAttachments();
    invalidate();
    return () => {
      detachTransformControls();
      disposeEditorLightHelperGroup(group);
    };
  }, [invalidate, lights]);

  useEffect(() => {
    const applySelectionScale = (): void => {
      if (isGizmoPointerActive()) {
        return;
      }
      const group = groupRef.current;
      if (group === null) {
        return;
      }
      const selection = useSelectionStore.getState().selection;
      const document = useSceneStore.getState().document;
      for (const child of group.children) {
        const target = lightSelectionFromObject(child);
        if (target === null) {
          continue;
        }
        const light = document.lights[target.id];
        if (light === undefined) {
          continue;
        }
        const selected =
          selection?.kind === "light" && selection.id === target.id;
        child.scale.setScalar(
          editorLightHelperDisplayScale(light.intensity, selected),
        );
      }
      invalidate();
    };
    const unsubscribe = useSelectionStore.subscribe((state, prev) => {
      if (selectionIdentityChanged(state.selection, prev.selection)) {
        applySelectionScale();
      }
    });
    applySelectionScale();
    return () => {
      unsubscribe();
    };
  }, [invalidate, lights]);

  const handleClick = (event: ThreeEvent<MouseEvent>): void => {
    const target = lightSelectionFromObject(event.object);
    if (target === null) {
      return;
    }
    event.stopPropagation();
    useSelectionStore.getState().select(target);
    invalidate();
  };

  return (
    <group
      ref={groupRef}
      name={EDITOR_LIGHT_HELPER_ROOT_NAME}
      userData={{ [EDITOR_ONLY_USER_DATA_KEY]: true }}
      onClick={handleClick}
    />
  );
}
