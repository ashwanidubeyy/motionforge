import {
  addPrimitiveToScene,
  deserializeScene,
  removeObjectFromScene,
  serializeScene,
  setSceneBackgroundColor,
  type PrimitiveKind,
} from "@motionforge/core";
import { validateSceneDocument } from "@motionforge/schema";
import { sceneWithPrimitivesFixture } from "@motionforge/schema/fixtures";
import {
  applyDocumentEdit,
  applyDocumentReplace,
} from "../actions/scene-document-write";
import { useSelectionStore } from "../stores/selection-store";
import { useSceneStore } from "../stores/scene-store";
import { getActiveSceneHandle } from "../viewport/scene-bridge-registry";
import { checkDocumentHandleSync, type SyncCheckResult } from "./check-sync";

export type MotionforgeDevApi = {
  loadFixture: () => void;
  addPrimitive: (kind: PrimitiveKind) => void;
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
  applyDocumentEdit(result.data);
}

export function registerMotionforgeDevHook(): void {
  const api: MotionforgeDevApi = {
    loadFixture: () => {
      const validated = validateSceneDocument(sceneWithPrimitivesFixture);
      if (!validated.ok) {
        console.error("motionforge dev: invalid fixture", validated.errors);
        return;
      }
      const serialized = serializeScene(validated.data);
      if (!serialized.ok) {
        console.error("motionforge dev: invalid fixture", serialized.errors);
        return;
      }
      const loaded = deserializeScene(serialized.data);
      if (!loaded.ok) {
        console.error("motionforge dev: fixture load failed", loaded.errors);
        return;
      }
      applyDocumentReplace(loaded.data);
    },
    addPrimitive: (kind) => {
      const current = useSceneStore.getState().document;
      applyDocumentResult(addPrimitiveToScene(current, kind));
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