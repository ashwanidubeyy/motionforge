import { SCHEMA_VERSION } from "@motionforge/schema";
import {
  coreErr,
  coreOk,
  type CoreResult,
} from "./results.js";

export type SceneMigrationStep = {
  fromVersion: number;
  toVersion: number;
  migrate: (document: unknown) => unknown;
};

function readSchemaVersion(document: unknown): number | null {
  if (document === null || typeof document !== "object" || Array.isArray(document)) {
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
      current = step.migrate(current);
      currentVersion = step.toVersion;
    }

    return coreOk(current);
  }
}