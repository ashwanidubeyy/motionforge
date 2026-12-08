# 0022 – Editor command package

Date: 2026-12-08
Milestone / task: M2.7
Status: partial (package and Node tests done; owner has not reviewed the public API)

## Objective

Add `@motionforge/editor` with command objects, undo/redo, and transactions that coalesce. Tests run in Node. The package does not depend on runtime, React, or Three.js.

## What was implemented

- New workspace package `packages/editor` (`@motionforge/editor`), patterned on `packages/core`. Dependencies are `@motionforge/schema` and `@motionforge/core` at `workspace:*`, and `vitest@5.1.2`. ESLint rejects imports of `react`, `react-dom`, `three`, `@react-three/*`, and `@motionforge/runtime`.
- Commands store the records they change, not a full document snapshot: `addObject` (object, light, or camera), `deleteObject` (subtree, light, or camera), `setTransform`, `rename`, `groupObjects`, `setMaterial` (assignment or material fields), `setCamera`, `setParent`, `setVisible`, `setGeometry`, `setLight`, `setBackground`.
- Each stored command has `updatedAt.before` and `updatedAt.after`. Apply writes the after payload and `updatedAt.after`. Undo writes the before payload and `updatedAt.before`. Neither path calls `touchMetadata` or `new Date()`. Core mutators always call `touchMetadata`, so the editor writes the payload and validates with `validateSceneDocument` instead of re-entering those mutators. `@motionforge/core` is still used for `CoreResult` and `canonicalJsonStringify`.
- Delete of the last camera fails. Delete of the active camera stores the replacement `activeCameraId` in the same command. Delete of an object stores the subtree and both `rootIds` arrays.
- `groupObjects` is one command: the new group, each member's previous `parentId`, and both `rootIds` arrays.
- History: `execute` pushes one entry and clears redo. `undo` / `redo` move that entry. A transaction (`beginTransaction` / `commitTransaction` / `rollbackTransaction`) updates the working document immediately. Same command type and same target keep the original `before` and replace `after`. Commit pushes one history entry, or nothing if before and after are equal, and clears redo. Rollback restores the document captured at begin, including `updatedAt`.
- Lights and cameras have no `name` field in schema v2. `createRenameCommand` renames objects and returns a typed error for a light or camera id.

## Files created or modified

- `packages/editor/package.json` – package scripts and workspace deps
- `packages/editor/tsconfig.json` – extends the base config
- `packages/editor/eslint.config.js` – bans React, Three.js, and runtime
- `packages/editor/vitest.config.ts` – Node tests under `src/**/*.test.ts`
- `packages/editor/src/command-types.ts` – command union
- `packages/editor/src/create-command.ts` – draft builders
- `packages/editor/src/apply-command.ts` – do/undo writes
- `packages/editor/src/payload-equal.ts` – coalesce and no-op
- `packages/editor/src/history.ts` – stacks and transactions
- `packages/editor/src/index.ts` – public exports
- `packages/editor/src/editor-history.test.ts` – Node tests
- `pnpm-lock.yaml` – importer `packages/editor`

## How it works (key design, data flow)

`create*Command` reads the current document and returns a draft. `execute` stamps `updatedAt` from the document and the injected clock, applies the after payload, and pushes history. Undo applies the before payload. A transaction absorbs drafts with `coalesceCommands` and commits them as one `HistoryEntry`.

## Public APIs / types added

- `createEditorHistory`, `execute`, `undo`, `redo`, `beginTransaction`, `commitTransaction`, `rollbackTransaction`
- `createAddObjectCommand`, `createAddLightCommand`, `createAddCameraCommand`, `createDeleteCommand`, `createSetTransformCommand`, `createRenameCommand`, `createGroupObjectsCommand`, `createSetMaterialAssignmentCommand`, `createSetMaterialFieldsCommand`, `createSetCameraCommand`, `createSetParentCommand`, `createSetVisibleCommand`, `createSetGeometryCommand`, `createSetLightCommand`, `createSetBackgroundCommand`
- Types: `EditorHistory`, `EditorCommand`, `CommandDraft`, `EditorClock`, `HistoryEntry`

## Dependencies added (exact versions)

No new npm packages. `vitest@5.1.2` is the existing pin. Workspace links: `@motionforge/schema`, `@motionforge/core`.

## Verification (real results)

- `node -v` → `v26.14.0`
- `pnpm install --frozen-lockfile` → lockfile up to date, Done in 558ms
- `pnpm turbo run typecheck lint test` → **15 successful, 15 total**
  - schema: typecheck pass, lint pass, **20** tests
  - core: typecheck pass, lint pass, **37** tests
  - editor: typecheck pass, lint pass (no warning output), **10** tests
  - runtime: typecheck pass, lint pass, **40** tests
  - studio: typecheck pass, lint pass, **103** tests
- `pnpm --filter @motionforge/studio build` → built in 1.21s
- `grep -r __motionforgeDev apps/studio/dist || true` → no output

Editor tests cover add object/light/camera undo/redo, light delete, subtree delete and `rootIds`, last-camera refusal, active-camera switch inside one delete, transform/rename/visible/geometry/parent/material/light/camera/background undo, one `groupObjects` undo, exact `updatedAt` on undo with the clock not called again on redo, redo cleared by a new command and by commit, a 20-step light transaction as one history entry, and rollback of `updatedAt`.

## Incomplete / TODO

Owner review (not claimed here): read the public API in `packages/editor/src/index.ts` and confirm `packages/editor/src` does not import React or Three.js.

Studio does not call this package yet. That is M2.8. Do not start M2.8 until this review is done.

## Related docs (decisions, earlier implementations)

- `decisions/0011-milestone-2-plan.md` (M2.7, command table, transactions)
- `0020-m2-6-id-patching.md`
- `0021-m2-6-strict-v1-migration.md`

## Supersedes (if any)

None. Studio still writes through `applyDocumentEdit` until M2.8.
