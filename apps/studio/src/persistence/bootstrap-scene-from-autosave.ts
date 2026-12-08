import { applyDocumentReplace } from "../actions/scene-document-write";
import {
  loadSceneFromAutosaveStorage,
  showCorruptAutosaveWarning,
} from "./scene-autosave";
import { createBrowserSceneStorage } from "./scene-storage";

export function bootstrapSceneFromAutosave(): void {
  const storage = createBrowserSceneStorage();
  if (storage === null) {
    return;
  }
  const loaded = loadSceneFromAutosaveStorage(storage);
  if (loaded.kind === "loaded") {
    applyDocumentReplace(loaded.document);
    return;
  }
  if (loaded.kind === "corrupt") {
    showCorruptAutosaveWarning();
  }
}