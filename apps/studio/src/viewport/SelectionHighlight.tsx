import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Group } from "three";
import { useSceneStore } from "../stores/scene-store";
import { useSelectionStore } from "../stores/selection-store";
import { readSelectionOutlineColor } from "./editor-theme";
import { getActiveSceneHandle } from "./scene-bridge-registry";
import {
  attachSelectionOutline,
  type SelectionOutlineHandle,
} from "./selection-outline-helper";
import {
  registerSelectionOutlineRebuild,
  registerSelectionOutlineRefresh,
  unregisterSelectionOutlineRegistry,
} from "./selection-outline-registry";

export function SelectionHighlight() {
  const invalidate = useThree((state) => state.invalidate);
  const groupRef = useRef<Group>(null);
  const outlineRef = useRef<SelectionOutlineHandle | null>(null);

  useEffect(() => {
    const clearOutline = (): void => {
      outlineRef.current?.dispose();
      outlineRef.current = null;
    };

    const syncOutline = (): void => {
      clearOutline();
      const group = groupRef.current;
      const selectedId = useSelectionStore.getState().selectedObjectId;
      if (group === null || selectedId === null) {
        invalidate();
        return;
      }
      const mapped = getActiveSceneHandle()?.objectMap.get(selectedId);
      if (mapped === undefined) {
        invalidate();
        return;
      }
      outlineRef.current = attachSelectionOutline(
        group,
        mapped,
        readSelectionOutlineColor(),
      );
      invalidate();
    };

    const unsubscribeSelection = useSelectionStore.subscribe((state, prev) => {
      if (state.selectedObjectId !== prev.selectedObjectId) {
        syncOutline();
      }
    });

    const refreshOutlineTransform = (): void => {
      if (outlineRef.current !== null) {
        const result = outlineRef.current.update();
        if (result === "skipped") {
          return;
        }
        invalidate();
        return;
      }
      syncOutline();
    };

    const unsubscribeDocument = useSceneStore.subscribe((state, prev) => {
      if (state.document === prev.document) {
        return;
      }
      if (useSelectionStore.getState().selectedObjectId !== null) {
        refreshOutlineTransform();
      }
    });

    registerSelectionOutlineRefresh(refreshOutlineTransform);
    registerSelectionOutlineRebuild(syncOutline);
    syncOutline();

    return () => {
      unsubscribeSelection();
      unsubscribeDocument();
      unregisterSelectionOutlineRegistry();
      clearOutline();
    };
  }, [invalidate]);

  return <group ref={groupRef} />;
}