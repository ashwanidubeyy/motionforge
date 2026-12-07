# 0017 – Runtime point and spot lights

Date: 2026-12-07
Milestone / task: M2.5
Status: complete

## Objective

Allow `buildScene` for documents with point and spot lights; track lights by id; update/remove/dispose safely.

## What was implemented

- `LightingManager`: point and spot creation; `motionforgeId` on all light types; `updateLight`, `removeLight`, `dispose`.
- `build-validation`: ambient, directional, point, spot allowed.
- `RuntimeSceneHandle.dispose` disposes lights via injected `LightingManager`.
- Tests including full migrated `car.json` build.

## Verification (real results)

- `pnpm turbo run typecheck lint test`: **12/12**; runtime **25** tests.

## Incomplete / TODO

- Studio light-only edits still trigger full rebuild until M2.6.
- SceneHandle public API does not expose light patch methods yet (manager is internal to build/dispose).