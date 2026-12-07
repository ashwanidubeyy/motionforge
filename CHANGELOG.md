# Changelog

## Unreleased

### Added

- Monorepo scaffold (pnpm workspaces, Turborepo, TypeScript strict base, ESLint, Prettier) — M1.1–M1.3 (`implementations/0001-monorepo-tooling.md`).
- Scene document schema v1 in `@motionforge/schema` with validation, fixtures, and tests — M1.4–M1.5 (`implementations/0002-scene-schema-v1.md`).
- Core serialization, migration manager, factory, and round-trip tests in `@motionforge/core` — M1.6–M1.7 (`implementations/0003-core-serialization.md`).
- Runtime `buildScene`, `BuildSceneResult`, `SceneHandle`, and nine Vitest tests (fixture, transforms, subtree removal, dispose, core round-trip) in `@motionforge/runtime` — M1.8 (`implementations/0004-runtime-scene-builder.md`).

### Changed

- `@motionforge/core` is a devDependency of `@motionforge/runtime` (tests only).

- `@react-three/fiber` and `@react-three/drei` are runtime `dependencies` in `@motionforge/studio`.