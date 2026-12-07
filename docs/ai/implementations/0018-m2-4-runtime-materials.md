# 0018 – Runtime materials by materialId

Date: 2026-12-07
Milestone / task: M2.4
Status: complete

## Objective

Meshes resolve `materialId` from `document.materials`, share `MeshStandardMaterial` instances, reference-count releases, and patch without rebuilding the graph.

## What was implemented

- `MaterialRegistry`: acquire/release, `updateMaterial` (in-place), `disposeAll`.
- `buildScene` / `addObject` / `replaceObject` / `removeObject` wired to registry.
- `SceneHandle.setObjectMaterial` and `SceneHandle.updateMaterial`.
- `ResourceManager` tracks geometries only (materials owned by registry).

## Verification (real results)

- `pnpm turbo run typecheck lint test`: **12/12**; runtime **32** tests (`material-registry.test.ts`).

## Incomplete / TODO

- **M2.2**: car acceptance palette in document `materials` (runtime ready to render it).