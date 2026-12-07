# 0015 – Schema v2 and v1→v2 migration

Date: 2026-12-07
Milestone / task: M2.1
Status: complete

## Objective

Ship `schemaVersion: 2` with materials, extended geometries, lights, and `group` in Zod; register a default 1→2 migration so Milestone 1 JSON still opens via `deserializeScene`.

## What was implemented

- **Schema v1 preserved** in `scene-schema-v1.ts` with `validateSceneDocumentV1`.
- **Schema v2** in `scene-schema.ts` (`SCHEMA_VERSION = 2`): `materials`, `materialId` on meshes, `group`, cylinder/torus geometry, directional `position`/`target`, point/spot lights.
- **Defaults** `material-defaults.ts` (`material-default`, directional pose for migrated v1).
- **Cross-reference validation** for material refs, material key/id alignment, cross-kind id uniqueness.
- **Migration** `migrate-v1-to-v2.ts`, registered in `scene-deserializer.ts`.
- **Factories** `createEmptyScene` and `createPrimitiveObject` emit v2 documents with default material.
- **Consumers** Studio/runtime harness/dev hook load the v1 primitives fixture through `deserializeScene` (migrate + validate).
- **Runtime compile shim**: directional lights use document pose; build validation rejects cylinder/torus/group until M2.3; geometry factory explicit for box/sphere/plane only.

## Files created or modified

- `packages/schema/src/scene-schema-v1.ts` – v1 Zod schema
- `packages/schema/src/scene-schema.ts` – v2 schema
- `packages/schema/src/material-defaults.ts` – default standard material + migrated directional pose
- `packages/schema/src/validate-v1.ts` – v1-only validator
- `packages/schema/src/validate.ts`, `cross-ref.ts`, `create-empty-scene.ts`, `index.ts`
- `packages/schema/src/__tests__/scene-schema-v2.test.ts`, `scene-schema.test.ts`
- `packages/core/src/migrations/migrate-v1-to-v2.ts`, `scene-deserializer.ts`, `scene-factory.ts`
- `packages/core/src/__tests__/core-roundtrip.test.ts`, `scene-document-edits.test.ts`
- `packages/runtime/src/lighting-manager.ts`, `geometry-factory.ts`, `build-validation.ts`, `scene-manager.ts`
- `packages/runtime/src/__tests__/build-scene.test.ts`, `packages/runtime/harness/main.ts`
- `apps/studio/src/dev/motionforge-dev-hook.ts`, `HierarchyPanel.tsx`, `viewport/scene-sync/diff-scenes.ts` + related tests

## How it works (key design, data flow)

1. `deserializeScene` parses JSON → `SceneMigrationManager.migrate` (1→2 when needed) → `validateSceneDocument` (Zod + cross-ref).
2. v1 meshes gain `materialId: "material-default"` and a `materials` map with one gray standard material; directional lights gain fixed migration pose `(5,10,7)` → origin.
3. `validateSceneDocument` rejects `schemaVersion !== 2`; v1-only tools use `validateSceneDocumentV1` on the preserved v1 fixture.

## Public APIs / types added

- `SCHEMA_VERSION = 2`, `SCHEMA_VERSION_V1`, `validateSceneDocumentV1`
- `StandardMaterial`, extended light/geometry/object unions on `SceneDocument`
- `migrateDocumentV1ToV2` (core), default step `fromVersion: 1, toVersion: 2`

## Dependencies added (exact versions)

None.

## Verification (real results)

- Node: v26.14.0
- `pnpm turbo run typecheck lint test`: **12/12 tasks successful**
  - schema: 20 tests; core: 24 tests; runtime: 16 tests; studio: 93 tests
- studio lint: 0 errors, 1 warning (`SceneBridge` exhaustive-deps, pre-existing)
- `pnpm --filter @motionforge/studio build`: **success** (vite 8.4.1)

## Incomplete / TODO

- **M2.2**: `car.json` / showcase v1-export → v2-target fixtures not converted in this task.
- **M2.3–M2.5**: runtime does not build cylinder/torus/group or point/spot lights; per-mesh materials from document not applied (still default gray).

## Related docs (decisions, earlier implementations)

- `decisions/0011-milestone-2-plan.md` (M2.1 acceptance)
- `implementations/0002-scene-schema-v1.md`, `0003-core-serialization.md`

## Supersedes (if any)

Extends `0002-scene-schema-v1.md` for authoring/validation default (v2); v1 schema file retained for migration input tests.