import {
  validateSceneDocument,
  type SceneDocument,
  type SceneValidationError,
} from "@motionforge/schema";
import { migrateDocumentV1ToV2 } from "./migrations/migrate-v1-to-v2.js";
import { migrateDocumentV2ToV3 } from "./migrations/migrate-v2-to-v3.js";
import { migrateDocumentV3ToV4 } from "./migrations/migrate-v3-to-v4.js";
import {
  SceneMigrationManager,
  type SceneMigrationStep,
} from "./scene-migration-manager.js";
import { coreErr, coreOk, type CoreResult } from "./results.js";

const defaultMigrationManager = new SceneMigrationManager();

defaultMigrationManager.register({
  fromVersion: 1,
  toVersion: 2,
  migrate: migrateDocumentV1ToV2,
});

defaultMigrationManager.register({
  fromVersion: 2,
  toVersion: 3,
  migrate: migrateDocumentV2ToV3,
});

defaultMigrationManager.register({
  fromVersion: 3,
  toVersion: 4,
  migrate: migrateDocumentV3ToV4,
});

function mapValidationErrors(
  errors: SceneValidationError[],
): CoreResult<SceneDocument> {
  return coreErr(
    errors.map((issue) => ({
      path: issue.path,
      message: issue.message,
    })),
  );
}

export type DeserializeSceneOptions = {
  migrationManager?: SceneMigrationManager;
  migrationSteps?: SceneMigrationStep[];
};

export function deserializeScene(
  jsonString: string,
  options?: DeserializeSceneOptions,
): CoreResult<SceneDocument> {
  if (jsonString.length === 0) {
    return coreErr([
      { path: "(root)", message: "Expected a JSON document string" },
    ]);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString) as unknown;
  } catch {
    return coreErr([{ path: "(root)", message: "Invalid JSON syntax" }]);
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return coreErr([
      { path: "(root)", message: "Scene document must be a JSON object" },
    ]);
  }

  const migrationManager =
    options?.migrationManager ??
    (options?.migrationSteps !== undefined
      ? new SceneMigrationManager({ steps: options.migrationSteps })
      : defaultMigrationManager);

  const migrated = migrationManager.migrate(parsed);
  if (!migrated.ok) {
    return coreErr(migrated.errors);
  }

  const validated = validateSceneDocument(migrated.data);
  if (!validated.ok) {
    return mapValidationErrors(validated.errors);
  }

  return coreOk(validated.data);
}