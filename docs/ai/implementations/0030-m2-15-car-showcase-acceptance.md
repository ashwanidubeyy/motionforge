# 0030 – M2.15 car showcase Studio acceptance

Date: 2026-12-08
Milestone / task: M2.15
Status: complete

## Objective

Automate Studio acceptance for `examples/product-showcase/car.json` (Open JSON path, viewport patch sync, hierarchy, inspector, undo) without changing the showcase palette or layout.

## What was implemented

- Studio acceptance suite `apps/studio/src/actions/product-showcase-car-acceptance.test.tsx`: `parseSceneFileText` / `applyDocumentReplace`, `buildScene`, id-patch material/light/transform edits, hierarchy + inspector render smoke, point-light inspector undo, light-helper coverage, serialize round-trip.
- `editorLightHelperBasicMaterial` in `editor-light-helpers.ts` so tests read helper materials via `unknown` narrowing (eslint-safe; same pattern as dispose).
- M2.14 marked verified by owner in `PROJECT_STATE.md`.
- No `car.json` content changes (byte-identical to `scene.v2-target.json`).

## Files created or modified

- `apps/studio/src/actions/product-showcase-car-acceptance.test.tsx` – Studio car acceptance tests
- `apps/studio/src/viewport/editor-light-helpers.ts` – `editorLightHelperBasicMaterial`
- `apps/studio/src/viewport/editor-light-helpers.test.ts` – use helper for color assertion
- `docs/ai/PROJECT_STATE.md` – M2.14 verified; M2.15 status
- `CHANGELOG.md`, `docs/ai/sessions/2026-12-08-s13.md`

## How it works (key design, data flow)

Open JSON and autosave both use `parseSceneFileText` → `deserializeScene` → `applyDocumentReplace`. Edits in tests go through existing `executeSceneCommand` / inspector commit helpers and viewport `diffScenes` + `applyOperations` (no second document writer).

## Public APIs / types added

- `editorLightHelperBasicMaterial(object: Object3D): MeshBasicMaterial` (Studio viewport helper reader)

## Dependencies added (exact versions)

None.

## Verification (real results)

- `node -v`: v26.14.0
- `pnpm install --frozen-lockfile`: OK
- `@motionforge/schema`: typecheck pass, lint pass, **20** tests pass
- `@motionforge/core`: typecheck pass, lint pass, **37** tests pass
- `@motionforge/editor`: typecheck pass, lint pass, **10** tests pass
- `@motionforge/runtime`: typecheck pass, lint pass, **40** tests pass
- `@motionforge/studio`: typecheck pass, lint pass (1 warning: `Viewport.tsx` exhaustive-deps), **177** tests pass
- `pnpm turbo run typecheck lint test`: **15/15** tasks successful
- `pnpm --filter @motionforge/studio build`: OK
- `grep -r __motionforgeDev apps/studio/dist`: no matches

## Incomplete / TODO

- Owner manual browser checklist: Open `car.json` in Studio; inspect hierarchy, materials (`material-neon`), lights (`light-blue`, `light-purple`, ambient, key), camera (`camera-main`); edit + undo/redo; console cleanliness.

## Related docs (decisions, earlier implementations)

- `decisions/0011-milestone-2-plan.md` (M2.15)
- `implementations/0019-m2-2-product-showcase.md`, `0029-m2-14-toolbar-primitives-lights.md`

## Supersedes (if any)

None.