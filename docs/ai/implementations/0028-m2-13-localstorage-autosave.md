# 0028 – M2.13 localStorage autosave

Date: 2026-12-08
Milestone / task: M2.13 — Autosave
Status: complete (awaiting owner manual verify)

## Objective

Persist the scene document to `localStorage` after committed commands and document replacement; restore on startup via `deserializeScene`; quarantine corrupt saves; handle `QuotaExceededError` without clobbering the last good save.

## What was implemented

- `apps/studio/src/persistence/`: envelope format (`storageVersion`, `savedAt`, `documentJson`), save/load, quarantine key, bootstrap before React mount.
- Autosave hooks on `executeSceneCommand`, `commitSceneTransaction`, undo/redo, and `applyDocumentReplace` (not on transaction steps or rollback).
- `AutosaveBanner` + `autosave-feedback-store` for corrupt-restore and quota warnings (dismissible, non-blocking).

## Files created or modified

- `apps/studio/src/persistence/*` – autosave core and tests
- `apps/studio/src/stores/autosave-feedback-store.ts` – banner state
- `apps/studio/src/components/AutosaveBanner.tsx` – Studio banner UI
- `apps/studio/src/main.tsx` – `bootstrapSceneFromAutosave()` before render
- `apps/studio/src/components/EditorShell.tsx` – banner placement
- `apps/studio/src/actions/scene-command-executor.ts` – save after commits
- `apps/studio/src/actions/scene-document-write.ts` – save after replace
- `apps/studio/src/constants/ui.ts` – autosave copy
- `apps/studio/src/components/inspector/InspectorHexField.test.tsx` – remove unused import (lint)

## How it works (key design, data flow)

1. **Save:** `serializeScene` → JSON envelope → `motionforge:scene-autosave`. On `setItem` quota failure, re-write the previous raw string (if any) and set `UI.autosave.quotaExceeded`.
2. **Load (startup):** read envelope → `deserializeScene(documentJson)` → `applyDocumentReplace`. On parse/deserialize failure, move raw bytes to `motionforge:scene-autosave-quarantine`, clear main key, show corrupt banner, keep default scene from store init.
3. **Hooks:** stable document only — committed commands, transaction commit, undo/redo, Open JSON / New scene replace.

## Public APIs / types added

- `persistSceneAutosave`, `loadSceneFromAutosaveStorage`, `bootstrapSceneFromAutosave`, `SCENE_AUTOSAVE_KEY`, `SCENE_AUTOSAVE_QUARANTINE_KEY`

## Dependencies added (exact versions)

None.

## Verification (real results)

- `node -v`: v26.14.0
- `pnpm install --frozen-lockfile`: OK
- `pnpm turbo run typecheck lint test`: 15/15 tasks OK
  - schema: 20 tests; core: 37; editor: 10; runtime: 40; studio: **160** (incl. 7 autosave tests)
- `pnpm --filter @motionforge/studio build`: OK
- `grep -r __motionforgeDev apps/studio/dist || true`: no matches
- Studio lint: 1 existing warning (`Viewport.tsx` exhaustive-deps)
- Manual browser: **not run** (owner)

## Incomplete / TODO

- Owner manual checklist: edit → reload; corrupt entry + banner; quota simulation.

## Related docs (decisions, earlier implementations)

- `decisions/0011-milestone-2-plan.md` §8, M2.13
- `0023-m2-8-studio-executor.md`

## Supersedes (if any)

None.