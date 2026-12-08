import {
  addPrimitiveToScene,
  createDefaultScene,
  serializeScene,
} from "@motionforge/core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyDocumentReplace } from "../actions/scene-document-write";
import { addPrimitiveFromToolbar } from "../actions/create-primitive";
import { useAutosaveFeedbackStore } from "../stores/autosave-feedback-store";
import { useHistoryStore } from "../stores/history-store";
import { useSceneStore } from "../stores/scene-store";
import { useSelectionStore } from "../stores/selection-store";
import { useSceneDirtyStore } from "../stores/scene-dirty-store";
import { UI } from "../constants/ui";
import {
  SCENE_AUTOSAVE_KEY,
  SCENE_AUTOSAVE_QUARANTINE_KEY,
} from "./autosave-keys";
import { bootstrapSceneFromAutosave } from "./bootstrap-scene-from-autosave";
import { buildAutosaveEnvelope } from "./scene-autosave-envelope";
import {
  loadSceneFromAutosaveStorage,
  persistSceneAutosave,
} from "./scene-autosave";
import { createMemorySceneStorage, type SceneStorage } from "./scene-storage";

function resetStudioStores(document = createDefaultScene()): void {
  useSceneStore.setState({
    document,
    editorCameraEpoch: 0,
    setDocument: useSceneStore.getState().setDocument,
    replaceDocument: useSceneStore.getState().replaceDocument,
  });
  useHistoryStore.getState().resetHistory(document);
  useSelectionStore.setState({
    selection: null,
    selections: [],
    select: useSelectionStore.getState().select,
    clear: useSelectionStore.getState().clear,
  });
  useSceneDirtyStore.getState().markCleanFromDocument(document);
  useAutosaveFeedbackStore.setState({
    warning: null,
    showWarning: useAutosaveFeedbackStore.getState().showWarning,
    dismissWarning: useAutosaveFeedbackStore.getState().dismissWarning,
  });
}

function installStorage(storage: SceneStorage): void {
  vi.stubGlobal("localStorage", storage);
}

describe("scene autosave persistence", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    resetStudioStores();
  });

  it("round-trips through deserializeScene on load", () => {
    const storage = createMemorySceneStorage();
    const added = addPrimitiveToScene(createDefaultScene(), "sphere");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    const saved = persistSceneAutosave(added.data, storage);
    expect(saved.kind).toBe("saved");

    const loaded = loadSceneFromAutosaveStorage(storage);
    expect(loaded.kind).toBe("loaded");
    if (loaded.kind !== "loaded") {
      return;
    }
    expect(Object.keys(loaded.document.objects).length).toBe(1);
  });

  it("quarantines corrupt autosave payload and reports corrupt load", () => {
    const storage = createMemorySceneStorage();
    const corrupt = "{not-valid-envelope";
    storage.setItem(SCENE_AUTOSAVE_KEY, corrupt);

    const loaded = loadSceneFromAutosaveStorage(storage);
    expect(loaded.kind).toBe("corrupt");
    expect(storage.getItem(SCENE_AUTOSAVE_KEY)).toBeNull();
    expect(storage.getItem(SCENE_AUTOSAVE_QUARANTINE_KEY)).toBe(corrupt);
  });

  it("quarantines when deserializeScene fails", () => {
    const storage = createMemorySceneStorage();
    const raw = buildAutosaveEnvelope("{");
    storage.setItem(SCENE_AUTOSAVE_KEY, raw);

    const loaded = loadSceneFromAutosaveStorage(storage);
    expect(loaded.kind).toBe("corrupt");
    expect(storage.getItem(SCENE_AUTOSAVE_QUARANTINE_KEY)).toBe(raw);
  });

  it("preserves the previous save and warns on QuotaExceededError", () => {
    const inner = createMemorySceneStorage();
    const goodDoc = createDefaultScene();
    const goodJson = serializeScene(goodDoc);
    expect(goodJson.ok).toBe(true);
    if (!goodJson.ok) {
      return;
    }
    const previousRaw = buildAutosaveEnvelope(goodJson.data);
    inner.setItem(SCENE_AUTOSAVE_KEY, previousRaw);

    let failNextSet = true;
    const quotaStorage: SceneStorage = {
      getItem: (key) => inner.getItem(key),
      setItem: (key, value) => {
        if (failNextSet) {
          failNextSet = false;
          throw new DOMException("quota", "QuotaExceededError");
        }
        inner.setItem(key, value);
      },
      removeItem: (key) => {
        inner.removeItem(key);
      },
    };

    const bigger = addPrimitiveToScene(createDefaultScene(), "cube");
    expect(bigger.ok).toBe(true);
    if (!bigger.ok) {
      return;
    }
    const result = persistSceneAutosave(bigger.data, quotaStorage);
    expect(result.kind).toBe("quota");
    expect(inner.getItem(SCENE_AUTOSAVE_KEY)).toBe(previousRaw);
    expect(useAutosaveFeedbackStore.getState().warning).toBe(
      UI.autosave.quotaExceeded,
    );
  });

  it("persists after a committed command via the executor", () => {
    const storage = createMemorySceneStorage();
    installStorage(storage);
    resetStudioStores();

    const result = addPrimitiveFromToolbar("sphere");
    expect(result.ok).toBe(true);
    expect(storage.getItem(SCENE_AUTOSAVE_KEY)).not.toBeNull();

    const loaded = loadSceneFromAutosaveStorage(storage);
    expect(loaded.kind).toBe("loaded");
    if (loaded.kind !== "loaded") {
      return;
    }
    expect(Object.keys(loaded.document.objects).length).toBe(1);
  });

  it("persists after applyDocumentReplace", () => {
    const storage = createMemorySceneStorage();
    installStorage(storage);
    resetStudioStores();

    const added = addPrimitiveToScene(createDefaultScene(), "plane");
    expect(added.ok).toBe(true);
    if (!added.ok) {
      return;
    }
    applyDocumentReplace(added.data);
    expect(storage.getItem(SCENE_AUTOSAVE_KEY)).not.toBeNull();

    const loaded = loadSceneFromAutosaveStorage(storage);
    expect(loaded.kind).toBe("loaded");
    if (loaded.kind !== "loaded") {
      return;
    }
    expect(Object.keys(loaded.document.objects).length).toBe(1);
  });

  it("bootstrap restores autosave and shows banner for corrupt data", () => {
    const storage = createMemorySceneStorage();
    installStorage(storage);
    storage.setItem(SCENE_AUTOSAVE_KEY, "truncated");

    bootstrapSceneFromAutosave();
    expect(useAutosaveFeedbackStore.getState().warning).toBe(
      UI.autosave.corruptRestoredDefault,
    );
    expect(Object.keys(useSceneStore.getState().document.objects).length).toBe(
      0,
    );
  });
});