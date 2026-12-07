# 0003 – Core migration registry and result-type errors

Date: 2026-12-07  
Status: accepted

## Context

`@motionforge/core` must serialize/deserialize scene JSON without React, Three.js, or throws for expected failures. Schema version will increase over time; M1 has no production migrations yet.

## Options considered (with trade-offs)

### Error handling in core APIs

- **Throw on invalid input:** Familiar in JS; hard for Studio to batch errors and breaks “no partial document” guarantees when callers forget try/catch.
- **Typed `CoreResult<T>` (chosen):** Mirrors `validateSceneDocument`; composable; explicit branches.

### Migration wiring

- **Inline version switches in deserializer:** Fast for one version; becomes unmaintainable.
- **`SceneMigrationManager` registry (chosen):** Register `fromVersion → toVersion` steps; chain until `SCHEMA_VERSION`; testable with fake v0→v1 in tests only.

### JSON determinism

- **`JSON.stringify` as-is:** Key order depends on insertion order.
- **Canonical sorted keys + 2-space pretty print (chosen):** Stable round-trip strings for tests and diffs.

## Decision

- Public core functions return `CoreResult` (`ok` + `data` or `errors` with `path` + `message`).
- `deserializeScene` order: JSON parse → object check → **migrate** → **validate** (never return partial docs).
- `serializeScene` validates then canonical stringify.
- Newer `schemaVersion` than supported: error message includes **“created by a newer version of MotionForge”**.

## Consequences

- Runtime and Studio call sites must branch on `ok` (M1.8+).
- Future migrations register steps on a shared manager instance or pass steps into deserialize options for tests.