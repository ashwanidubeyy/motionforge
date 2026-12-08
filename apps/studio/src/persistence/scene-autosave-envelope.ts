import { AUTOSAVE_STORAGE_VERSION } from "./autosave-keys";

export type SceneAutosaveEnvelope = {
  storageVersion: typeof AUTOSAVE_STORAGE_VERSION;
  savedAt: string;
  documentJson: string;
};

export function parseAutosaveEnvelope(
  raw: string,
): SceneAutosaveEnvelope | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
  if (parsed === null || typeof parsed !== "object") {
    return null;
  }
  const record = parsed as Record<string, unknown>;
  if (record.storageVersion !== AUTOSAVE_STORAGE_VERSION) {
    return null;
  }
  if (typeof record.savedAt !== "string") {
    return null;
  }
  if (typeof record.documentJson !== "string") {
    return null;
  }
  return {
    storageVersion: 1,
    savedAt: record.savedAt,
    documentJson: record.documentJson,
  };
}

export function buildAutosaveEnvelope(documentJson: string): string {
  const envelope: SceneAutosaveEnvelope = {
    storageVersion: 1,
    savedAt: new Date().toISOString(),
    documentJson,
  };
  return JSON.stringify(envelope);
}