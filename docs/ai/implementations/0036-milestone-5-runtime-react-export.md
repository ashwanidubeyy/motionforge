# 0036 – Milestone 5 runtime, React, export

Date: 2026-12-09
Milestone / task: M5 – runtime app, react, exporter, Studio export
Status: complete (owner acceptance pending)

## Objective

Ship consumer-facing runtime orchestration (`createMotionForgeApp`), `@motionforge/react` `MotionCanvas`, `@motionforge/exporter` bundle writer, Studio **Export bundle** UX, and `examples/react-minimal` per `decisions/0016-milestone-5-plan.md`.

## What was implemented

- `createMotionForgeApp` in `packages/runtime/src/motion-app.ts` with headless load, standalone mount, R3F render-host attach, M3 clip playback, M4 extensions, scroll progress, pointer dispatch, dispose.
- Runtime harness refactored to use `createMotionForgeApp`.
- `@motionforge/react` with `MotionCanvas` + scene loader (document / JSON / URL).
- `@motionforge/exporter` folder + standalone-web export, Rapier wasm copy, remote URL rejection, manifest sidecar.
- Studio **Export bundle** button (POST `/motionforge/export` Vite middleware; see `0037`) downloads zip; **Download JSON** unchanged.
- `examples/react-minimal` Vite app.

## Files created or modified

- `packages/runtime/src/motion-app.ts` – orchestrator API
- `packages/runtime/src/app-clip-playback.ts` – in-app `ClipPlaybackPort`
- `packages/react/*` – new package
- `packages/exporter/*` – new package
- `apps/studio/vite-export-plugin.ts` – dev export endpoint
- `apps/studio/src/actions/run-scene-export.ts` – client download trigger
- `examples/react-minimal/*` – consumer example

## How it works (key design, data flow)

Studio serializes the scene document → POST to dev middleware → `exportStandaloneWeb` writes `scene.json`, optional `assets/`, `chunks/rapier_*.wasm`, shell files → zip returned → browser download. React `MotionCanvas` deserializes input, attaches R3F `WebGLRenderer` as `MotionForgeRenderHost`, and ticks `createMotionForgeApp` in `useFrame`.

## Public APIs / types added

- `createMotionForgeApp`, `MotionForgeApp`, `MotionForgeRenderHost`, `MotionForgeAppError`
- `MotionCanvas`, `MotionCanvasProps`, `loadSceneDocument`
- `exportSceneBundle`, `exportStandaloneWeb`, `ExportManifest`, `createStandaloneZipBytes` (browser helper)

## Dependencies added (exact versions)

- `fflate@0.8.4` – exporter + Studio zip assembly (Apache-2.0 / MIT dual; used as MIT-structured zip lib)

## Verification (real results)

- `pnpm --filter @motionforge/runtime typecheck` – pass
- `pnpm --filter @motionforge/react typecheck` – pass
- `pnpm --filter @motionforge/exporter typecheck` – pass
- `pnpm --filter @motionforge/studio typecheck` – pass
- `pnpm --filter @motionforge/runtime lint` – pass
- `pnpm --filter @motionforge/react lint` – pass
- `pnpm --filter @motionforge/exporter lint` – pass
- `pnpm --filter @motionforge/studio lint` – pass (existing Viewport.tsx hooks warning)
- `pnpm --filter @motionforge/runtime test` – 49 passed
- `pnpm --filter @motionforge/react test` – 2 passed
- `pnpm --filter @motionforge/exporter test` – 4 passed
- `pnpm --filter @motionforge/studio test` – 185 passed
- Root `pnpm typecheck` (turbo) – still fails on pre-existing `@motionforge/core` ↔ `@motionforge/schema` cycle

## Incomplete / TODO

- Exporter CLI uses `register-ts-resolve.mjs` (`module.register` resolve hook) with `--experimental-strip-types`; Node 26 logs `DEP0205` until `registerHooks` can delegate non-`.js` paths without breaking resolution.
- Run `pnpm --filter @motionforge/exporter build:standalone` before shipping exports so `chunks/bootstrap.js` is a bundled ESM build (fallback copies raw TS source as `.js` when dist missing).
- Studio export middleware is **dev-server only**; production Studio build has no export endpoint unless a host API is added (M6).
- Owner manual: unzip export → `npx serve` → verify M4 interactions; run `examples/react-minimal` without Studio.

## Related docs (decisions, earlier implementations)

- `decisions/0016-milestone-5-plan.md`
- `implementations/0035-milestone-4-interactions.md`