import type { CommandDraft } from "@motionforge/editor";
import { coreOk, type CoreResult } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { useHistoryStore } from "../stores/history-store";
import { applyDocumentEdit } from "./scene-document-write";

export function executeSceneCommand(
  draft: CommandDraft,
): CoreResult<SceneDocument> {
  const result = useHistoryStore.getState().runCommand(draft);
  if (!result.ok) {
    return result;
  }
  applyDocumentEdit(result.data);
  return coreOk(result.data);
}

export function undoSceneEdit(): CoreResult<SceneDocument> {
  const result = useHistoryStore.getState().undoEdit();
  if (!result.ok) {
    return result;
  }
  applyDocumentEdit(result.data);
  return coreOk(result.data);
}

export function redoSceneEdit(): CoreResult<SceneDocument> {
  const result = useHistoryStore.getState().redoEdit();
  if (!result.ok) {
    return result;
  }
  applyDocumentEdit(result.data);
  return coreOk(result.data);
}
