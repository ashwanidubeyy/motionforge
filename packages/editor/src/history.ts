import { coreErr, coreOk, type CoreResult } from "@motionforge/core";
import type { SceneDocument } from "@motionforge/schema";
import { applyCommand } from "./apply-command.js";
import type { CommandDraft, EditorCommand } from "./command-types.js";
import { coalesceCommands, isNoOp } from "./payload-equal.js";

export type EditorClock = () => string;

export type HistoryEntry = {
  commands: EditorCommand[];
};

export type OpenTransaction = {
  label: string;
  beginDocument: SceneDocument;
  commands: EditorCommand[];
};

export type EditorHistory = {
  document: SceneDocument;
  undo: HistoryEntry[];
  redo: HistoryEntry[];
  transaction: OpenTransaction | null;
  clock: EditorClock;
};

const defaultClock: EditorClock = () => new Date().toISOString();

export function createEditorHistory(
  document: SceneDocument,
  clock: EditorClock = defaultClock,
): EditorHistory {
  return {
    document: structuredClone(document),
    undo: [],
    redo: [],
    transaction: null,
    clock,
  };
}

function fail(path: string, message: string): CoreResult<EditorHistory> {
  return coreErr([{ path, message }]);
}

function stamp(
  draft: CommandDraft,
  before: string,
  after: string,
): EditorCommand {
  return {
    ...draft,
    updatedAt: { before, after },
  };
}

function absorb(
  commands: EditorCommand[],
  command: EditorCommand,
): EditorCommand[] {
  const next = [...commands];
  const last = next[next.length - 1];
  if (last !== undefined) {
    const merged = coalesceCommands(last, command);
    if (merged !== null) {
      next[next.length - 1] = merged;
      return next;
    }
  }
  next.push(command);
  return next;
}

export function execute(
  history: EditorHistory,
  draft: CommandDraft,
): CoreResult<EditorHistory> {
  const stamped = stamp(
    structuredClone(draft),
    history.document.metadata.updatedAt,
    history.clock(),
  );
  if (isNoOp(stamped)) {
    return coreOk(history);
  }
  const applied = applyCommand(history.document, stamped, "do");
  if (!applied.ok) {
    return coreErr(applied.errors);
  }
  if (history.transaction !== null) {
    return coreOk({
      ...history,
      document: applied.data,
      redo: [],
      transaction: {
        ...history.transaction,
        commands: absorb(history.transaction.commands, stamped),
      },
    });
  }
  return coreOk({
    ...history,
    document: applied.data,
    undo: [...history.undo, { commands: [stamped] }],
    redo: [],
  });
}

export function undo(history: EditorHistory): CoreResult<EditorHistory> {
  if (history.transaction !== null) {
    return fail("transaction", "Cannot undo while a transaction is open");
  }
  const entry = history.undo[history.undo.length - 1];
  if (entry === undefined) {
    return fail("undo", "Nothing to undo");
  }
  let document = history.document;
  for (let index = entry.commands.length - 1; index >= 0; index -= 1) {
    const command = entry.commands[index];
    if (command === undefined) {
      continue;
    }
    const applied = applyCommand(document, command, "undo");
    if (!applied.ok) {
      return coreErr(applied.errors);
    }
    document = applied.data;
  }
  return coreOk({
    ...history,
    document,
    undo: history.undo.slice(0, -1),
    redo: [...history.redo, entry],
  });
}

export function redo(history: EditorHistory): CoreResult<EditorHistory> {
  if (history.transaction !== null) {
    return fail("transaction", "Cannot redo while a transaction is open");
  }
  const entry = history.redo[history.redo.length - 1];
  if (entry === undefined) {
    return fail("redo", "Nothing to redo");
  }
  let document = history.document;
  for (const command of entry.commands) {
    const applied = applyCommand(document, command, "do");
    if (!applied.ok) {
      return coreErr(applied.errors);
    }
    document = applied.data;
  }
  return coreOk({
    ...history,
    document,
    undo: [...history.undo, entry],
    redo: history.redo.slice(0, -1),
  });
}

export function beginTransaction(
  history: EditorHistory,
  label: string,
): CoreResult<EditorHistory> {
  if (history.transaction !== null) {
    return fail("transaction", "A transaction is already open");
  }
  return coreOk({
    ...history,
    transaction: {
      label,
      beginDocument: structuredClone(history.document),
      commands: [],
    },
  });
}

export function commitTransaction(
  history: EditorHistory,
): CoreResult<EditorHistory> {
  const transaction = history.transaction;
  if (transaction === null) {
    return fail("transaction", "No transaction is open");
  }
  const commands = transaction.commands.filter((command) => !isNoOp(command));
  if (commands.length === 0) {
    return coreOk({
      ...history,
      document: structuredClone(transaction.beginDocument),
      transaction: null,
      redo: [],
    });
  }
  return coreOk({
    ...history,
    undo: [...history.undo, { commands }],
    redo: [],
    transaction: null,
  });
}

export function rollbackTransaction(
  history: EditorHistory,
): CoreResult<EditorHistory> {
  const transaction = history.transaction;
  if (transaction === null) {
    return fail("transaction", "No transaction is open");
  }
  return coreOk({
    ...history,
    document: structuredClone(transaction.beginDocument),
    transaction: null,
  });
}
