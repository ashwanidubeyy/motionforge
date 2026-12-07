import {
  addPrimitiveToScene,
  removeObjectFromScene,
  setObjectTransform,
  setSceneBackgroundColor,
} from "@motionforge/core";
import { validateSceneDocument } from "@motionforge/schema";
import { sceneWithPrimitivesFixture } from "@motionforge/schema/fixtures";
import type { PrimitiveKind } from "@motionforge/core";
import { useSelectionStore } from "../stores/selection-store";
import { useSceneStore } from "../stores/scene-store";
import { getActiveSceneHandle } from "../viewport/scene-bridge-registry";
import { checkDocumentHandleSync, type SyncCheckResult } from "./check-sync";

export type MotionforgeDevApi = {
  loadFixture: () => void;
  addPrimitive: (kind: PrimitiveKind) => void;
  moveObject: (id: string, x: number, y: number, z: number) => void;
  removeObject: (id: string) => void;
  setBackground: (hex: string) => void;
  checkSync: () => SyncCheckResult;
  select: (id: string) => void;
};

function applyDocumentResult(
  result: ReturnType<typeof addPrimitiveToScene>,
): void {
  if (!result.ok) {
    console.error("motionforge dev:", result.errors);
    return;
  }
  useSceneStore.getState().setDocument(result.data);
}

export function registerMotionforgeDevHook(): void {
  const api: MotionforgeDevApi = {
    loadFixture: () => {
      const validated = validateSceneDocument(sceneWithPrimitivesFixture);
      if (!validated.ok) {
        console.error("motionforge dev: invalid fixture", validated.errors);
        return;
      }
      useSceneStore.getState().setDocument(validated.data);
    },
    addPrimitive: (kind) => {
      const current = useSceneStore.getState().document;
      applyDocumentResult(addPrimitiveToScene(current, kind));
    },
    moveObject: (id, x, y, z) => {
      const current = useSceneStore.getState().document;
      const object = current.objects[id];
      if (object === undefined) {
        console.error(`motionforge dev: unknown object "${id}"`);
        return;
      }
      applyDocumentResult(
        setObjectTransform(current, id, {
          ...object.transform,
          position: { x, y, z },
        }),
      );
    },
    removeObject: (id) => {
      const current = useSceneStore.getState().document;
      applyDocumentResult(removeObjectFromScene(current, id));
    },
    setBackground: (hex) => {
      const current = useSceneStore.getState().document;
      applyDocumentResult(setSceneBackgroundColor(current, hex));
    },
    checkSync: () => {
      return checkDocumentHandleSync(
        useSceneStore.getState().document,
        getActiveSceneHandle(),
        useSelectionStore.getState().selectedObjectId,
      );
    },
    select: (id) => {
      if (useSceneStore.getState().document.objects[id] === undefined) {
        console.error(`motionforge dev: unknown object "${id}"`);
        return;
      }
      useSelectionStore.getState().select(id);
    },
  };
  window.__motionforgeDev = api;
}

declare global {
  interface Window {
    __motionforgeDev?: MotionforgeDevApi;
  }
}