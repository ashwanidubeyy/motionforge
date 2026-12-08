import { SCHEMA_VERSION } from "@motionforge/schema";
import { coreErr, coreOk, type CoreResult } from "./results.js";

export type SceneMigrationStep = {
  fromVersion: number;
  toVersion: number;
  migrate: (document: unknown) => unknown;
};

function isMigrationFailure(
  value: unknown,
): value is { ok: false; errors: { path: string; message: string }[] } {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  if (record.ok !== false || !Array.isArray(record.errors)) {
    return false;
  }
  if ("schemaVersion" in record) {
    return false;
  }
  return record.errors.every((error: unknown) => {
    if (error === null || typeof error !== "object") {
      return false;
    }
    const issue = error as Record<string, unknown>;
    return typeof issue.path === "string" && typeof issue.message === "string";
  });
}

function readSchemaVersion(document: unknown): number | null {
  if (
    document === null ||
    typeof document !== "object" ||
    Array.isArray(document)
  ) {
    return null;
  }
  const versionValue = (document as Record<string, unknown>).schemaVersion;
  if (typeof versionValue !== "number" || !Number.isFinite(versionValue)) {
    return null;
  }
  return versionValue;
}

export class SceneMigrationManager {
  private readonly supportedVersion: number;

  private readonly stepsByFromVersion = new Map<number, SceneMigrationStep>();

  constructor(options?: {
    supportedVersion?: number;
    steps?: SceneMigrationStep[];
  }) {
    this.supportedVersion = options?.supportedVersion ?? SCHEMA_VERSION;
    for (const step of options?.steps ?? []) {
      this.stepsByFromVersion.set(step.fromVersion, step);
    }
  }

  register(step: SceneMigrationStep): void {
    this.stepsByFromVersion.set(step.fromVersion, step);
  }

  migrate(document: unknown): CoreResult<unknown> {
    const startVersion = readSchemaVersion(document);
    if (startVersion === null) {
      return coreErr([
        {
          path: "schemaVersion",
          message: "Document must include a finite numeric schemaVersion",
        },
      ]);
    }

    if (startVersion > this.supportedVersion) {
      return coreErr([
        {
          path: "schemaVersion",
          message:
            "This document was created by a newer version of MotionForge and cannot be opened.",
        },
      ]);
    }

    let current: unknown = document;
    let currentVersion = startVersion;

    while (currentVersion < this.supportedVersion) {
      const step = this.stepsByFromVersion.get(currentVersion);
      if (step === undefined) {
        return coreErr([
          {
            path: "schemaVersion",
            message: `No migration path from version ${String(currentVersion)} to version ${String(this.supportedVersion)}`,
          },
        ]);
      }
      if (step.toVersion <= currentVersion) {
        return coreErr([
          {
            path: "schemaVersion",
            message: `Invalid migration ${String(step.fromVersion)} -> ${String(step.toVersion)}`,
          },
        ]);
      }
      const migrated = step.migrate(current);
      if (isMigrationFailure(migrated)) {
        return coreErr(migrated.errors);
      }
      current = migrated;
      currentVersion = step.toVersion;
    }

    return coreOk(current);
  }
}
