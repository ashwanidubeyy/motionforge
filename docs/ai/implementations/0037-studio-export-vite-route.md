# 0037 – Studio export Vite route fix

Date: 2026-12-09
Milestone / task: M5.5 – Export bundle dev endpoint
Status: complete

## Objective

Fix `POST /motionforge/export` returning **404** when clicking **Export bundle** in Studio (`run-scene-export.ts` → same-origin `POST`).

## What was implemented

- Aligned client path to `/motionforge/export` (`motionforge-export.ts`); legacy `/__motionforge/export` still accepted in middleware.
- `vite-export-plugin.ts`: pathname parsing (strip query), POST-only (405 otherwise), `configureServer` + `configurePreviewServer`, dynamic `import("@motionforge/exporter")` so Vite config load does not fail on exporter subgraph.
- Studio `dev` / `build` / `preview` scripts run Vite via `node --import ../../packages/exporter/register-ts-resolve.mjs` so the export plugin and exporter TS resolve under Node.
- Tests: path helper, `run-scene-export` fetch URL, plugin middleware (405 GET, `next()` for other paths).

## Files created or modified

- `apps/studio/src/constants/motionforge-export.ts` – canonical path
- `apps/studio/vite-export-plugin.ts` – middleware handler + plugin
- `apps/studio/vite.config.ts` – registers plugin
- `apps/studio/package.json` – dev/build/preview with TS resolve hook
- `apps/studio/src/actions/run-scene-export.ts` – uses constant path
- `apps/studio/*.test.ts` – route/client/plugin tests

## How it works (key design, data flow)

Studio serializes the scene JSON → `fetch(MOTIONFORGE_EXPORT_PATH, { method: "POST", body: { sceneJson } })` → Vite Connect middleware → deserialize → `exportStandaloneWeb` → zip bytes → `application/zip` response → browser download.

## Public APIs / types added

None (Studio-internal route constant + Vite plugin).

## Dependencies added (exact versions)

None.

## Verification (real results)

- `pnpm --filter @motionforge/studio typecheck` – pass
- `pnpm --filter @motionforge/studio lint` – pass
- `pnpm --filter @motionforge/studio test` – 188 passed (54 files)
- `pnpm --filter @motionforge/exporter test` – 4 passed
- Manual: restarted `pnpm --filter @motionforge/studio dev` on **5173**; `curl -X POST http://localhost:5173/motionforge/export` with `examples/interactive-hero/scene.v4.json` → **200**, Zip archive ~199 KB
- Manual: Studio UI **Export bundle** → button disables then re-enables; no “Export failed … Not Found”

## Incomplete / TODO

- Production Studio `build` has no export API (unchanged; host API is M6).
- Vite warns about extensionless imports in config when using native config loader (cosmetic).

## Related docs (decisions, earlier implementations)

- `0036-milestone-5-runtime-react-export.md`
- `decisions/0016-milestone-5-plan.md`

## Supersedes (if any)

Clarifies export path and dev-server wiring described briefly in `0036` (`__motionforge/export`).