import { type ThreeEvent, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import { Group } from "three";
import { useSceneStore } from "../stores/scene-store";
import {
  selectionIdentityChanged,
  useSelectionStore,
} from "../stores/selection-store";
import {
  EDITOR_LIGHT_HELPER_ROOT_NAME,
  EDITOR_ONLY_USER_DATA_KEY,
  disposeEditorLightHelperGroup,
  fillEditorLightHelperGroup,
  lightSelectionFromObject,
} from "./editor-light-helpers";

export function EditorLightHelpers() {
  const invalidate = useThree((state) => state.invalidate);
  const groupRef = useRef<Group>(null);
  const lights = useSceneStore((state) => state.document.lights);

  useLayoutEffect(() => {
    const group = groupRef.current;
    if (group === null) {
      return;
    }
    fillEditorLightHelperGroup(group, lights);
    invalidate();
    return () => {
      disposeEditorLightHelperGroup(group);
    };
  }, [invalidate, lights]);

  useEffect(() => {
    const applySelectionScale = (): void => {
      const group = groupRef.current;
      if (group === null) {
        return;
      }
      const selection = useSelectionStore.getState().selection;
      for (const child of group.children) {
        const target = lightSelectionFromObject(child);
        const selected =
          selection?.kind === "light" && target?.id === selection.id;
        child.scale.setScalar(selected ? 1.4 : 1);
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
