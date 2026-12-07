# 0007 – Studio viewport, grid, axes, preview lights (M1.11 + M1.12)

Date: 2026-12-07
Milestone / task: M1 – steps 11–12
Status: partial — **implemented, awaiting manual verification**

## Objective

Replace the Studio viewport placeholder with an R3F `Canvas`, editor orbit camera (seeded from `createDefaultScene()`), Drei grid + axes helpers, and temporary lights. No document sync, objects, or selection (M1.13+).

## Editor camera vs document camera

The **editor camera** (`EditorCamera.tsx`: R3F `PerspectiveCamera` + Drei `OrbitControls`) is viewport navigation state only. Initial fov/near/far/position/target come from `createDefaultScene()`’s active camera via `getEditorCameraConfigFromDefaultScene()`. **Orbit, pan, and zoom never mutate the scene JSON.** The document camera remains authoritative for serialized scenes; M1.13 will render document content through this view without writing orbit back to the document (`decisions/0006-editor-camera-and-demand-frameloop.md`).

## What was implemented

- `src/viewport/`: `Viewport`, `ViewportCanvas`, `EditorCamera`, `EditorGrid`, `EditorAxes`, `TemporaryLights`, `CanvasGlLifecycle`, `webgl.ts`, `editor-camera-config.ts`, `editor-theme.ts`.
- `frameloop="demand"`, `dpr={[1, 2]}`; Drei `OrbitControls` `enableDamping={false}` (invalidates on drag via R3F demand mode — confirm manually).
- Grid/axes `userData.motionforgeEditorOnly` — not serialized.
- WebGL2 gate; context lost overlay + `preventDefault`; `webglcontextrestored` increments canvas session key to remount.
- `@motionforge/core` dependency for default camera seed only.

## Files created or modified

- `apps/studio/src/viewport/*`, `constants/ui.ts`, `index.css` (grid tokens), `EditorShell.tsx`
- Removed `ViewportPlaceholder.tsx`
- `apps/studio/src/viewport/Viewport.fallback.test.tsx`, updated `App.test.tsx`
- `apps/studio/package.json` (`@motionforge/core` workspace)
- `docs/ai/decisions/0006-editor-camera-and-demand-frameloop.md`

## Verification (real results)

```
node -v → v26.14.0
pnpm install --frozen-lockfile → Done

pnpm --filter @motionforge/studio typecheck — exit 0
pnpm --filter @motionforge/studio lint — exit 0
pnpm --filter @motionforge/studio test — Test Files 2, Tests 2 passed
pnpm --filter @motionforge/studio build — exit 0 (chunk >500 kB warning)

pnpm turbo run typecheck lint test — 12 successful (runtime 10, schema 14, core 16, studio 2)
```

**Vitest note:** `THREE_CJS_DEPRECATED` Node warning when importing R3F/drei in tests (not a browser runtime failure).

**3D rendering:** not tested in CI (decision 0001). Manual browser verification required.

**Context restore:** `CanvasGlLifecycle` listens for `webglcontextrestored`, bumps `canvasSession` in `Viewport.tsx` to remount `ViewportCanvas`. Verified by code review; **manual:** DevTools → Rendering → “Lose WebGL context”, then restore — overlay should clear and grid return after remount.

## Peer / build warnings

- Vite build: bundle >500 kB (three + R3F + drei).
- Vitest: `THREE_CJS_DEPRECATED` from transitive CJS `require("three")` in test Node process.

## Incomplete / TODO

- M1.13 removes `TemporaryLights` when document lights sync via runtime.
- Manual viewport sign-off.

## Related docs

- `decisions/0006-editor-camera-and-demand-frameloop.md`
- `decisions/0001-milestone-1-plan.md`