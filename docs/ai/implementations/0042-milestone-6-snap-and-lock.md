# 0042 – Milestone 6 snap to grid and object lock

Date: 2026-12-09
Milestone / task: M6.A snap · M6.E lock
Status: complete

## Objective

Deliver README items **snap to grid** and **lock objects**, plus select the new group after **Group selection** for clearer ungroup flow.

## What was implemented

- Optional schema field `locked` on scene objects (v2 + v4); `setLocked` editor command with undo.
- Hierarchy **Lck / Unl** control; locked rows labeled `(locked)`; gizmo detached and inspector transform read-only when locked.
- Viewport **Snap** toggle (move-only): on gizmo release, position rounds to `EDITOR_GRID_CELL_SIZE` (0.5, matches `EditorGrid`).
- After grouping, selection switches to the new `group` row.

## Files created or modified

- `packages/schema/src/scene-schema-v2.ts`, `scene-schema.ts` – `locked?`
- `packages/editor` – `SetLockedCommand`, `createSetLockedCommand`, apply/undo/payload-equal
- `apps/studio/src/viewport/editor-grid-config.ts`, `transform/snap-transform.ts`
- `apps/studio/src/scene/object-lock.ts`, `actions/hierarchy-edits.ts`
- `apps/studio/src/transform/transform-commit-guard.ts`, `viewport/EditorTransformControls.tsx`
- `apps/studio/src/components/HierarchyPanel.tsx`, `TransformModeToolbar.tsx`, `InspectorObjectPanel.tsx`
- `apps/studio/src/constants/ui.ts`, `viewport/EditorGrid.tsx`, `stores/viewport-store.ts`

## How it works (key design, data flow)

- Snap runs in `handleTransformDragEnd` when `snapToGrid` and transform mode `translate`.
- Lock is document-backed; runtime export ignores it (editor guard only).

## Public APIs / types added

- `createSetLockedCommand` (`@motionforge/editor`)
- `setHierarchyObjectLocked` / `toggleHierarchyObjectLocked` (Studio)

## Dependencies added (exact versions)

- None

## Verification (real results)

- typecheck: `pnpm --filter @motionforge/studio typecheck` exit 0
- lint: not run
- tests: `@motionforge/editor` 14 passed; `@motionforge/studio` 195 passed (includes `snap-transform.test.ts`)
- manual check: not run in browser this session

## Incomplete / TODO

- Snap to other objects, alignment/distribution, pivot, collections, geometry edit mode.

## Related docs

- `implementations/0041-milestone-6-object-creation.md`
- `decisions/0017-product-roadmap-milestones-6-14.md`

## Supersedes

- None