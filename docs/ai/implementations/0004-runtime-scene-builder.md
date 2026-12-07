# 0004 – Runtime scene builder (M1.8)

Date: 2026-12-07
Milestone / task: M1 – step 8
Status: complete

## Objective

Build a Three.js scene from a validated `SceneDocument` in `@motionforge/runtime`, returning a `SceneHandle` with incremental add/remove/transform and full disposal. Vitest coverage in Node (no WebGL). No React or Studio imports.

## What was implemented

- `buildScene(document, options?)` → `BuildSceneResult` (`ok: true` + `SceneHandle`, or `ok: false` + typed errors). Unsupported camera/light types do not throw.
- `SceneHandle`: `scene`, `camera`, `objectMap`, `getObject`, `applyTransform`, `addObject`, `removeObject`, `setAspect`, `dispose`.
- Modules: `GeometryFactory`, `MaterialFactory`, `ObjectFactory`, `CameraManager`, `LightingManager`, `ResourceManager`, `SceneManager`, `RuntimeSceneHandle`, `build-validation`, `transform`.
- Hierarchy via `parentId` / `rootIds`; Euler XYZ radians on transforms.
- **removeObject:** removes entire subtree; each mesh geometry disposed; shared default material left intact until full `dispose`.
- **Post-dispose:** `getObject` → `undefined`; `applyTransform`, `addObject`, `removeObject` no-op (no throw); `dispose()` idempotent.
- ESLint import guards (react, @react-three/*, studio).

## Files created or modified

- `packages/runtime/src/*.ts` (factories, managers, handle, build-results, build-validation)
- `packages/runtime/src/__tests__/build-scene.test.ts` (9 Vitest cases)
- `packages/runtime/vitest.config.ts`, `eslint.config.js`, `package.json` (`test`: `vitest run`, no `--passWithNoTests`)
- `docs/ai/decisions/0004-runtime-default-material-and-plane-orientation.md`

## Public APIs / types added

- `BuildSceneResult`, `BuildSceneError` exported from `@motionforge/runtime`.

## Dependencies

- **dependencies:** `@motionforge/schema` workspace, `three@0.187.0`
- **devDependencies:** `@motionforge/core` workspace (round-trip tests only), `vitest@5.1.2`, `@types/three@0.187.0`

## Verification (real results)

**2026-12-07 — Node v26.14.0**

```
pnpm --filter @motionforge/runtime test
 RUN  v5.1.2
 Test Files  1 passed (1)
      Tests  9 passed (9)
   Duration  346ms
```

- **pnpm --filter @motionforge/runtime typecheck:** exit 0
- **pnpm --filter @motionforge/runtime lint:** exit 0
- **pnpm turbo run typecheck lint test:** Tasks 12 successful, 12 total; runtime 9 tests passed

### Test cases (`build-scene.test.ts`)

1. Shared fixture — object count, names, geometry types, transforms, visibility, hierarchy, camera, lights, background.
2. `applyTransform` — target only; no new geometries/materials.
3. `addObject` / `removeObject` — `objectMap` consistency.
4. `removeObject` with children — subtree removed; child geometries disposed.
5. `removeObject` — geometry disposed; shared material not disposed per mesh.
6. `dispose` — geometry/material `dispose` spies; shared material once; maps cleared; second `dispose` safe.
7. Post-dispose — reads/mutators no-op, no throw.
8. Core round trip — `createDefaultScene`, primitives, serialize, deserialize, `buildScene`.
9. Unsupported camera/light — typed error result, no throw.

## Builder fixes during testing

- `buildScene` returns `BuildSceneResult` instead of throwing on unsupported camera/light.
- `LightingManager` no longer maps non-ambient lights to directional by default.
- Subtree removal and disposal behavior aligned with decision 0004.

## Incomplete / TODO

- M1.9 browser dev harness not started.

## Related docs

- `decisions/0004-runtime-default-material-and-plane-orientation.md`
- `decisions/0002-scene-document-flat-structure-and-rotation.md`