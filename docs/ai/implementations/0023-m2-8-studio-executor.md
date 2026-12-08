# 0023 – Studio command executor and undo wiring

Date: 2026-12-08
Milestone / task: M2.8
Status: partial (wired and tested in Node/jsdom; owner manual Studio checklist not done)

## Objective

Route toolbar primitive creation and gizmo transform commits through `@motionforge/editor` with undo/redo. Clear history on Open JSON and New scene.

## What was implemented

- `stores/history-store.ts` — Zustand store wrapping `EditorHistory` from `@motionforge/editor` (`runCommand`, `undoEdit`, `redoEdit`, `resetHistory`, `canUndo`, `canRedo`). Initialized from `useSceneStore` document at module load.
- `actions/scene-command-executor.ts` — `executeSceneCommand`, `undoSceneEdit`, `redoSceneEdit`: update history then `applyDocumentEdit`.
- `applyDocumentReplace` — calls `resetHistory` so Open JSON and New scene drop undo/redo.
- `create-primitive.ts` — `addPrimitiveFromToolbar` uses `createAddObjectCommand` + `executeSceneCommand`.
- `commit-transform.ts` — validation only; ok result is `{ objectId, transform }` without core `setObjectTransform`.
- `transform-commit-guard.ts` — clears `setGizmoPointerActive(false)` before `createSetTransformCommand` + `executeSceneCommand`.
- `hooks/use-history-shortcuts.ts` — Cmd/Ctrl+Z undo, Shift+Cmd/Ctrl+Z and Ctrl+Y redo; skips `input`, `textarea`, `select`, contenteditable.
- `EditorShell.tsx` — mounts `useHistoryShortcuts`.

Production edits for toolbar add and gizmo commit go through the executor. DEV hook and direct `applyDocumentEdit` in tests bypass history.

## Files created or modified

- `apps/studio/package.json` — `@motionforge/editor` workspace dependency
- `apps/studio/src/stores/history-store.ts` (new)
- `apps/studio/src/actions/scene-command-executor.ts` (new)
- `apps/studio/src/actions/scene-command-executor.test.ts` (new)
- `apps/studio/src/hooks/use-history-shortcuts.ts` (new)
- `apps/studio/src/hooks/use-history-shortcuts.test.tsx` (new)
- `apps/studio/src/actions/scene-document-write.ts`
- `apps/studio/src/actions/create-primitive.ts`
- `apps/studio/src/actions/commit-transform.ts`
- `apps/studio/src/actions/commit-transform.test.ts`
- `apps/studio/src/actions/scene-document-io.test.ts`
- `apps/studio/src/transform/transform-commit-guard.ts`
- `apps/studio/src/components/EditorShell.tsx`
- `pnpm-lock.yaml` — studio importer lists editor

## How it works (key design, data flow)

1. User action builds a command draft (`createAddObjectCommand` or `createSetTransformCommand`).
2. `executeSceneCommand` runs `execute` on the history store, then `applyDocumentEdit` with the resulting document.
3. `SceneBridge` syncs from the store. Gizmo drags mutate Three.js only until drag end; flag clears before document write.
4. Undo/redo run `undo`/`redo` on history and the same `applyDocumentEdit` path (restores `metadata.updatedAt` from command payloads).

## Verification (real results)

- `node -v` → `v26.14.0`
- `pnpm install --frozen-lockfile` → Done in 991ms
- `pnpm turbo run typecheck lint test` → **15 successful, 15 total**
  - schema: **20** tests
  - core: **37** tests
  - editor: **10** tests
  - runtime: **40** tests
  - studio: **109** tests (was 103; +5 executor, +1 shortcuts)
- `pnpm --filter @motionforge/studio build` → built in 1.04s
- `grep -r __motionforgeDev apps/studio/dist || true` → no output

## Incomplete / TODO

Owner manual checklist (not claimed here):

- Studio `http://localhost:5173`: add primitive, gizmo drag, one undo reverts whole drag; redo; new edit after undo clears redo.
- Open JSON and New scene: undo must not return to the previous scene.

Inspector and other edits still bypass the executor until M2.9+.

## Related docs

- `0022-m2-7-editor-commands.md`
- `decisions/0011-milestone-2-plan.md` (M2.8)

## Supersedes (if any)

None. Replaces direct `setObjectTransform` + `applyDocumentEdit` on gizmo commit and toolbar add.