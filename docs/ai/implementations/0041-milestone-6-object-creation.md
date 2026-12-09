# 0041 – Milestone 6 object creation (first slice)

Date: 2026-12-09
Milestone / task: M6.A – primitives, duplicate, ungroup, transform space
Status: complete

## Objective

Ship the first **Milestone 6** editor features from `decisions/0017`: full primitive set (cone, capsule), hierarchy duplicate/ungroup with undo, and world/local gizmo space.

## What was implemented

- Schema **`cone`** and **`capsule`** mesh geometry types; runtime `GeometryFactory` builds `ConeGeometry` / `CapsuleGeometry`.
- `PrimitiveKind` extended; Studio **Add…** menu, inspector geometry fields, and default placement.
- Editor commands **`duplicateObjects`** and **`ungroupObjects`** with apply/undo; Studio hierarchy toolbar actions and selection focus on duplicates.
- Viewport **World / Local** transform space toggle wired to `TransformControls.setSpace`.

## Files created or modified

- `packages/schema/src/scene-schema-v2.ts` – cone/capsule geometry schemas
- `packages/core/src/scene-factory.ts` – primitive kinds and defaults
- `packages/runtime/src/geometry-factory.ts` – Three.js cone/capsule
- `packages/editor/src/command-types.ts`, `apply-command.ts`, `create-hierarchy-command.ts`, `payload-equal.ts`, `index.ts`
- `packages/editor/src/create-hierarchy-command.test.ts` – duplicate/ungroup apply tests
- `packages/runtime/src/__tests__/geometry-and-groups.test.ts` – cone/capsule build test
- `apps/studio/src/actions/duplicate-objects.ts`, `copy-naming.ts`, `hierarchy-edits.ts`
- `apps/studio/src/components/AddObjectMenu.tsx`, `HierarchyPanel.tsx`, `TransformModeToolbar.tsx`
- `apps/studio/src/components/inspector/InspectorObjectPanel.tsx`, `inspector/geometry-equal.ts`
- `apps/studio/src/stores/viewport-store.ts`, `viewport/EditorTransformControls.tsx`
- `apps/studio/src/constants/ui.ts`, `actions/primitive-naming.ts`, `actions/primitive-placement.ts`

## How it works (key design, data flow)

- **Duplicate:** Studio clones selected subtree roots (excluding nested multi-select), remaps ids, offsets root copies by `(1,0,1)`, names with `allocateCopyName`, then one `duplicateObjects` command updates `objects` and `rootIds`.
- **Ungroup:** Children receive the group’s `parentId`; group record is deleted; `rootIds` promoted when the group was a scene root.
- **Transform space:** Zustand `transformSpace` drives `TransformControls.setSpace` on change and attach.

## Public APIs / types added

- `createDuplicateObjectsCommand`, `createUngroupObjectsCommand` (`@motionforge/editor`)
- `DuplicateObjectsCommand`, `UngroupObjectsCommand` command types
- `duplicateHierarchyObjects`, `ungroupHierarchyObject` (Studio actions)

## Dependencies added (exact versions)

- None

## Verification (real results)

- typecheck: `pnpm --filter @motionforge/studio typecheck` exit 0
- lint: not run (no eslint invocation this session)
- tests: `@motionforge/schema` 29 passed; `@motionforge/runtime` 59 passed; `@motionforge/editor` 14 passed; `@motionforge/studio` 193 passed
- manual check: not run in browser this session

## Incomplete / TODO

- M6 geometry edit mode, booleans, modifiers, snap, pivot, lock, collections (see `decisions/0017` and README checklist).

## Related docs (decisions, earlier implementations)

- `decisions/0017-product-roadmap-milestones-6-14.md`
- `implementations/0024-m2-9-hierarchy-commands.md`

## Supersedes (if any)

- None