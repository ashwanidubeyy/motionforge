import {
  beginTransaction,
  commitTransaction,
  execute,
  rollbackTransaction,
  type CommandDraft,
} from "@motionforge/editor";
import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { useHistoryStore } from "../stores/history-store";
import { persistSceneAutosaveFromBrowser } from "../persistence/scene-autosave";
import { applyDocumentEdit } from "./scene-document-write";

function autosaveAfterCommittedDocument(document: SceneDocument): void {
  persistSceneAutosaveFromBrowser(document);
}

export function executeSceneCommand(
  draft: CommandDraft,
): CoreResult<SceneDocument> {
  const result = useHistoryStore.getState().runCommand(draft);
  if (!result.ok) {
    return result;
  }
  applyDocumentEdit(result.data);
  autosaveAfterCommittedDocument(result.data);
  return coreOk(result.data);
}

export function undoSceneEdit(): CoreResult<SceneDocument> {
  const result = useHistoryStore.getState().undoEdit();
  if (!result.ok) {
    return result;
  }
  applyDocumentEdit(result.data);
  autosaveAfterCommittedDocument(result.data);
  return coreOk(result.data);
}

export function redoSceneEdit(): CoreResult<SceneDocument> {
  const result = useHistoryStore.getState().redoEdit();
  if (!result.ok) {
    return result;
  }
  applyDocumentEdit(result.data);
  autosaveAfterCommittedDocument(result.data);
  return coreOk(result.data);
}

export function beginSceneTransaction(label: string): CoreResult<void> {
  const opened = beginTransaction(useHistoryStore.getState().history, label);
  if (!opened.ok) {
    return coreErr(opened.errors);
  }
  useHistoryStore.setState({ history: opened.data });
  return coreOk(undefined);
}

export function runSceneTransactionStep(
  draft: CommandDraft,
): CoreResult<SceneDocument> {
  const history = useHistoryStore.getState().history;
  if (history.transaction === null) {
    return coreErr([{ path: "transaction", message: "No transaction is open" }]);
  }
  const stepped = execute(history, draft);
  if (!stepped.ok) {
    return coreErr(stepped.errors);
  }
  useHistoryStore.setState({ history: stepped.data });
  applyDocumentEdit(stepped.data.document);
  return coreOk(stepped.data.document);
}

export function commitSceneTransaction(): CoreResult<SceneDocument> {
  const committed = commitTransaction(useHistoryStore.getState().history);
  if (!committed.ok) {
    return coreErr(committed.errors);
  }
  useHistoryStore.setState({ history: committed.data });
  applyDocumentEdit(committed.data.document);
  autosaveAfterCommittedDocument(committed.data.document);
  return coreOk(committed.data.document);
}

export function rollbackSceneTransaction(): CoreResult<SceneDocument> {
  const rolled = rollbackTransaction(useHistoryStore.getState().history);
  if (!rolled.ok) {
    return coreErr(rolled.errors);
  }
  useHistoryStore.setState({ history: rolled.data });
  applyDocumentEdit(rolled.data.document);
  return coreOk(rolled.data.document);
}

export function applyInspectorCommand(
  draft: CoreResult<CommandDraft>,
): CoreResult<SceneDocument> {
  if (!draft.ok) {
    return draft;
  }
  const history = useHistoryStore.getState().history;
  if (history.transaction !== null) {
    return runSceneTransactionStep(draft.data);
  }
  return executeSceneCommand(draft.data);
}
