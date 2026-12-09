import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Group } from "three";
import { meshGeometryEqual } from "../inspector/geometry-equal";
import { useSceneStore } from "../stores/scene-store";
import {
  objectSelectionSetChanged,
  selectedObjectIds,
  selectionIdentityChanged,
  useSelectionStore,
} from "../stores/selection-store";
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
  const outlinesRef = useRef<SelectionOutlineHandle[]>([]);

  useEffect(() => {
    const clearOutlines = (): void => {
      for (const outline of outlinesRef.current) {
        outline.dispose();
      }
      outlinesRef.current = [];
    };

    const syncOutline = (): void => {
      clearOutlines();
      const group = groupRef.current;
      if (group === null) {
        invalidate();
        return;
      }
      const objectIds = selectedObjectIds(
        useSelectionStore.getState().selections,
      );
      const handle = getActiveSceneHandle();
      const color = readSelectionOutlineColor();
      const nextOutlines: SelectionOutlineHandle[] = [];
      for (const objectId of objectIds) {
        const mapped = handle?.objectMap.get(objectId);
        if (mapped === undefined) {
          continue;
        }
        nextOutlines.push(attachSelectionOutline(group, mapped, color));
      }
      outlinesRef.current = nextOutlines;
      invalidate();
    };

    const unsubscribeSelection = useSelectionStore.subscribe((state, prev) => {
      if (
        selectionIdentityChanged(state.selection, prev.selection) ||
        objectSelectionSetChanged(state.selections, prev.selections)
      ) {
        syncOutline();
      }
    });

    const refreshOutlineTransform = (): void => {
      if (outlinesRef.current.length === 0) {
        syncOutline();
        return;
      }
      let didUpdate = false;
      for (const outline of outlinesRef.current) {
        const result = outline.update();
        if (result === "updated") {
          didUpdate = true;
        }
      }
      if (didUpdate) {
        invalidate();
      }
    };

    const unsubscribeDocument = useSceneStore.subscribe((state, prev) => {
      if (state.document === prev.document) {
        return;
      }
      const objectIds = selectedObjectIds(
        useSelectionStore.getState().selections,
      );
      if (objectIds.length === 0) {
        return;
      }
      let geometryChanged = false;
      for (const objectId of objectIds) {
        const nextObject = state.document.objects[objectId];
        const prevObject = prev.document.objects[objectId];
        if (
          nextObject?.type === "mesh" &&
          prevObject?.type === "mesh" &&
          !meshGeometryEqual(nextObject.geometry, prevObject.geometry)
        ) {
          geometryChanged = true;
          break;
        }
      }
      if (geometryChanged) {
        syncOutline();
        return;
      }
      refreshOutlineTransform();
    });

    registerSelectionOutlineRefresh(refreshOutlineTransform);
    registerSelectionOutlineRebuild(syncOutline);
    syncOutline();

    return () => {
      unsubscribeSelection();
      unsubscribeDocument();
      unregisterSelectionOutlineRegistry();
      clearOutlines();
    };
  }, [invalidate]);

  return <group ref={groupRef} />;
}