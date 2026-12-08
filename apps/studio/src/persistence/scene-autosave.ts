import { deserializeScene, serializeScene } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import {
  SCENE_AUTOSAVE_KEY,
  SCENE_AUTOSAVE_QUARANTINE_KEY,
} from "./autosave-keys";
import {
  buildAutosaveEnvelope,
  parseAutosaveEnvelope,
} from "./scene-autosave-envelope";
import {
  createBrowserSceneStorage,
  isStorageQuotaError,
  type SceneStorage,
} from "./scene-storage";
import { useAutosaveFeedbackStore } from "../stores/autosave-feedback-store";
import { UI } from "../constants/ui";

export type AutosaveLoadResult =
  | { kind: "absent" }
  | { kind: "loaded"; document: SceneDocument }
  | { kind: "corrupt" };

function quarantineRawAutosave(storage: SceneStorage, raw: string): void {
  storage.setItem(SCENE_AUTOSAVE_QUARANTINE_KEY, raw);
  storage.removeItem(SCENE_AUTOSAVE_KEY);
}

export function loadSceneFromAutosaveStorage(
  storage: SceneStorage,
): AutosaveLoadResult {
  const raw = storage.getItem(SCENE_AUTOSAVE_KEY);
  if (raw === null || raw.length === 0) {
    return { kind: "absent" };
  }
  const envelope = parseAutosaveEnvelope(raw);
  if (envelope === null) {
    quarantineRawAutosave(storage, raw);
    return { kind: "corrupt" };
  }
  const deserialized = deserializeScene(envelope.documentJson);
  if (!deserialized.ok) {
    quarantineRawAutosave(storage, raw);
    return { kind: "corrupt" };
  }
  return { kind: "loaded", document: deserialized.data };
}

export type PersistAutosaveResult =
  | { kind: "saved" }
  | { kind: "skipped" }
  | { kind: "quota" }
  | { kind: "serialize-failed" };

export function persistSceneAutosave(
  document: SceneDocument,
  storage: SceneStorage,
): PersistAutosaveResult {
  const serialized = serializeScene(document);
  if (!serialized.ok) {
    return { kind: "serialize-failed" };
  }
  const payload = buildAutosaveEnvelope(serialized.data);
  const previous = storage.getItem(SCENE_AUTOSAVE_KEY);
  try {
    storage.setItem(SCENE_AUTOSAVE_KEY, payload);
    return { kind: "saved" };
  } catch (error) {
    if (isStorageQuotaError(error)) {
      if (previous !== null) {
        try {
          storage.setItem(SCENE_AUTOSAVE_KEY, previous);
        } catch {
          /* keep whatever remains */
        }
      }
      useAutosaveFeedbackStore.getState().showWarning(UI.autosave.quotaExceeded);
      return { kind: "quota" };
    }
    throw error;
  }
}

export function persistSceneAutosaveFromBrowser(
  document: SceneDocument,
): PersistAutosaveResult {
  const storage = createBrowserSceneStorage();
  if (storage === null) {
    return { kind: "skipped" };
  }
  return persistSceneAutosave(document, storage);
}

export function showCorruptAutosaveWarning(): void {
  useAutosaveFeedbackStore
    .getState()
    .showWarning(UI.autosave.corruptRestoredDefault);
}