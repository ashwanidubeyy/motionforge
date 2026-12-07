# 0005 – Runtime browser harness (M1.9)

Date: 2026-12-07
Milestone / task: M1 – step 9
Status: complete (manual browser verification 2026-12-07)

## Objective

Standalone dev harness under `packages/runtime/harness/` that loads scene JSON in a browser via core deserialize + runtime `buildScene`, without Studio or React.

## What was implemented

- Vite app: `index.html`, `main.ts`, `styles.css`, `scene-info.ts` (not in package `exports` or library build).
- On load: shared fixture → `serializeScene` → `deserializeScene` → `buildScene` → `WebGLRenderer`.
- Read-only **Scene info** panel: object count, names/IDs, camera fov/near/far/position, lights type/intensity (`formatSceneInfo` + Vitest).
- Paste JSON, file input, **Load**; errors in overlay (`path: message`).
- `lastSuccessfulJson` retained; `webglcontextlost` → `preventDefault`, dispose GL objects, keep canvas/listeners; `webglcontextrestored` → reload from last JSON and clear message.
- `ResizeObserver`, `setAspect`, pixel ratio cap 2; render on load, resize, OrbitControls `change` only.
- WebGL2 probe before first renderer.
- Scripts: `harness:dev` (5174), `harness:build` → `harness-dist/` (gitignored).

## Resource cleanup (where)

| Resource | Each successful load / failed load attempt | `webglcontextlost` | `pagehide` (`shutdownHarness`) |
| -------- | -------------------------------------------- | -------------------- | ------------------------------ |
| `OrbitControls.dispose()` + `change` listener | `disposeWebGlSession` in `loadFromJson` start | `disposeWebGlSession({ keepCanvasForRestore: true })` | `disposeWebGlSession` |
| `ResizeObserver.disconnect()` | same | same | same |
| `SceneHandle.dispose()` | same | same | same |
| `WebGLRenderer.dispose()` | same | same | same |
| Canvas removed from DOM | same (unless waiting for restore) | canvas kept for restore event | removed |
| `webglcontextlost` / `webglcontextrestored` listeners | removed with canvas in `removeCanvasListeners` | kept on pending canvas | removed |
| Load / file `change` listeners | — | — | removed |
| `pagehide` listener | — | — | removed |

## Files created or modified

- `packages/runtime/harness/index.html`, `main.ts`, `styles.css`, `scene-info.ts`
- `packages/runtime/src/__tests__/scene-info.test.ts`
- `packages/runtime/vite.harness.config.ts`, `package.json`, `tsconfig.json`
- `.gitignore`, `docs/ai/KNOWN_ISSUES.md` (KI-004 Playwright future)

## Verification (real results)

- **pnpm --filter @motionforge/runtime test:** Test Files 2 passed; **Tests 10 passed** (9 `buildScene` + 1 `formatSceneInfo`); Duration 477ms
- **pnpm --filter @motionforge/runtime harness:build:** exit 0, built in 633ms (chunk size warning only)
- **pnpm turbo run typecheck lint test:** Tasks 12 successful, 12 total; Time 7.144s
- **Manual (required to close M1.9):** `pnpm --filter @motionforge/runtime harness:dev` → verify fixture, info panel, load errors, orbit, context loss/restore if testable

## Incomplete / TODO

- M1.10+ not started.
- KI-004: Playwright smoke test (future).

## Related docs

- `implementations/0004-runtime-scene-builder.md`