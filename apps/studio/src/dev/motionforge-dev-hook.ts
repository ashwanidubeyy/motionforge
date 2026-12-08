import {
  addPrimitiveToScene,
  deserializeScene,
  moveLight,
  removeObjectFromScene,
  renameObject,
  setActiveCamera,
  setCameraFov,
  setLightIntensity,
  setMaterialColor,
  setObjectVisible,
  setSceneBackgroundColor,
  type CoreResult,
  type PrimitiveKind,
} from "@motionforge/core";
import { sceneWithPrimitivesFixture } from "@motionforge/schema/fixtures";
import {
  applyDocumentEdit,
  applyDocumentReplace,
} from "../actions/scene-document-write";
import {
  objectIdOfSelection,
  useSelectionStore,
} from "../stores/selection-store";
import { useSceneStore } from "../stores/scene-store";
import type { SceneDocument } from "@motionforge/schema";
import { getActiveSceneHandle } from "../viewport/scene-bridge-registry";
import { checkDocumentHandleSync, type SyncCheckResult } from "./check-sync";

export type MotionforgeDevApi = {
  loadFixture: () => void;
  addPrimitive: (kind: PrimitiveKind) => void;
  removeObject: (id: string) => void;
  setObjectVisible: (id: string, visible: boolean) => void;
  renameObject: (id: string, name: string) => void;
  setMaterialColor: (materialId: string, hex: string) => void;
  setLightIntensity: (id: string, intensity: number) => void;
  moveLight: (id: string, x: number, y: number, z: number) => void;
  setCameraFov: (id: string, fov: number) => void;
  setActiveCamera: (id: string) => void;
  setBackground: (hex: string) => void;
  checkSync: () => SyncCheckResult;
  select: (id: string) => void;
};

function applyDocumentResult(result: CoreResult<SceneDocument>): void {
  if (!result.ok) {
    console.error("motionforge dev:", result.errors);
    return;
  }
  applyDocumentEdit(result.data);
}

export function registerMotionforgeDevHook(): void {
  const api: MotionforgeDevApi = {
    loadFixture: () => {
      const loaded = deserializeScene(
        JSON.stringify(sceneWithPrimitivesFixture),
      );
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
    setObjectVisible: (id, visible) => {
      const current = useSceneStore.getState().document;
      applyDocumentResult(setObjectVisible(current, id, visible));
    },
    renameObject: (id, name) => {
      const current = useSceneStore.getState().document;
      applyDocumentResult(renameObject(current, id, name));
    },
    setMaterialColor: (materialId, hex) => {
      const current = useSceneStore.getState().document;
      applyDocumentResult(setMaterialColor(current, materialId, hex));
    },
    setLightIntensity: (id, intensity) => {
      const current = useSceneStore.getState().document;
      applyDocumentResult(setLightIntensity(current, id, intensity));
    },
    moveLight: (id, x, y, z) => {
      const current = useSceneStore.getState().document;
      applyDocumentResult(moveLight(current, id, { x, y, z }));
    },
    setCameraFov: (id, fov) => {
      const current = useSceneStore.getState().document;
      applyDocumentResult(setCameraFov(current, id, fov));
    },
    setActiveCamera: (id) => {
      const current = useSceneStore.getState().document;
      applyDocumentResult(setActiveCamera(current, id));
    },
    setBackground: (hex) => {
      const current = useSceneStore.getState().document;
      applyDocumentResult(setSceneBackgroundColor(current, hex));
    },
    checkSync: () => {
      return checkDocumentHandleSync(
        useSceneStore.getState().document,
        getActiveSceneHandle(),
        objectIdOfSelection(useSelectionStore.getState().selection),
      );
    },
    select: (id) => {
      if (useSceneStore.getState().document.objects[id] === undefined) {
        console.error(`motionforge dev: unknown object "${id}"`);
        return;
      }
      useSelectionStore.getState().select({ kind: "object", id });
    },
  };
  window.__motionforgeDev = api;
}

declare global {
  interface Window {
    __motionforgeDev?: MotionforgeDevApi;
  }
}
