# 0003 – Core serialization and factory (M1.6–M1.7)

Date: 2026-12-07
Milestone / task: M1 – steps 6–7
Status: complete

## Objective

Implement `@motionforge/core` serializers, migration hook, and scene factory on top of `@motionforge/schema`, with Vitest round-trip coverage and ESLint import guards.

## What was implemented

- `serializeScene` / `deserializeScene` with `CoreResult` (no throws on expected failures).
- Canonical JSON (sorted keys, 2-space indent, trailing newline).
- `SceneMigrationManager` with step registry; v1 ships with no production steps.
- `createDefaultScene` (wraps `createEmptyScene`) and `createPrimitiveObject` (sphere, cube, plane) with injectable `idGenerator` / `clock`.
- ESLint `no-restricted-imports` for react/three/@react-three/*.

## Files created or modified

- `packages/core/src/results.ts`, `canonical-json.ts`, `scene-migration-manager.ts`, `scene-serializer.ts`, `scene-deserializer.ts`, `scene-factory.ts`, `index.ts`
- `packages/core/src/__tests__/core-roundtrip.test.ts`
- `packages/core/eslint.config.js`, `vitest.config.ts`, `package.json`, `tsconfig.json`
- `docs/ai/decisions/0003-core-migration-and-result-types.md`

## How it works (key design, data flow)

1. **Serialize:** `validateSceneDocument(scene)` → `canonicalJsonStringify`.
2. **Deserialize:** `JSON.parse` → migration manager → `validateSceneDocument`.
3. **Migrate:** compare `schemaVersion` to `SCHEMA_VERSION`; reject newer; chain registered steps for older.

## Public APIs / types added

- `serializeScene`, `deserializeScene`, `SceneMigrationManager`, `createDefaultScene`, `createPrimitiveObject`
- `CoreResult`, `CoreError`, `FactoryDeps`, `PrimitiveKind`, etc.

## Dependencies added (exact versions)

None (uses existing `@motionforge/schema` workspace + `nanoid@6.0.2`).

## Verification (real results)

- **pnpm --filter @motionforge/core typecheck:** exit 0
- **pnpm --filter @motionforge/core lint:** exit 0 (after probe removed)
- **pnpm --filter @motionforge/core test:** 16 passed
- **pnpm turbo run typecheck lint test:** 12 successful, 12 total
- **Restricted import probe:** temporary `import "three"` → `no-restricted-imports` error; file removed.

## Incomplete / TODO

- M1.8 runtime scene builder not started.
- Production v0→v1 migration not registered (by design for M1).

## Related docs

- `decisions/0003-core-migration-and-result-types.md`
- `implementations/0002-scene-schema-v1.md`

## Supersedes (if any)

(none)