# 0024 – Hierarchy commands in Studio

Date: 2026-12-08
Milestone / task: M2.9
Status: partial (code and tests done; owner manual checklist not done)

## Objective

Wire hierarchy rename, delete subtree, group, reparent, and visibility through `@motionforge/editor` and the Studio command executor.

## What was implemented

- `actions/hierarchy-edits.ts` — `renameHierarchyObject`, `deleteHierarchyObject`, `toggleHierarchyObjectVisible`, `setHierarchyObjectVisible`, `groupHierarchyObjects`, `reparentHierarchyObject` (all via `executeSceneCommand`).
- `actions/group-naming.ts` — `allocateGroupName` for new groups.
- `stores/hierarchy-ui-store.ts` — two-step reparent mode (`pendingReparentSourceId`).
- `stores/selection-store.ts` — `selectedObjectIds` and Cmd/Ctrl+toggle multi-select for grouping.
- `components/HierarchyPanel.tsx` — toolbar (group, move to root, cancel reparent), per-row actions (visibility, rename via prompt, reparent, delete), reparent-by-clicking-target.
- `selection/selection-document-sync.ts` — `pruneSelectionToDocument`; called from `applyDocumentEdit` so deleted selections clear without waiting for React effects.
- `constants/ui.ts` — hierarchy action labels and glyphs.

Group uses one `groupObjects` command. Delete uses editor subtree payload. Reparent rejects cycles and self-parent.

## Files created or modified

- `apps/studio/src/actions/hierarchy-edits.ts`, `hierarchy-edits.test.ts`, `group-naming.ts`
- `apps/studio/src/stores/hierarchy-ui-store.ts`
- `apps/studio/src/stores/selection-store.ts`
- `apps/studio/src/components/HierarchyPanel.tsx`, `HierarchyPanel.test.tsx`
- `apps/studio/src/constants/ui.ts`
- `apps/studio/src/selection/selection-document-sync.ts`
- `apps/studio/src/actions/scene-document-write.ts`

## How it works (key design, data flow)

UI handlers build editor command drafts and call `executeSceneCommand`. The history store applies the command and `applyDocumentEdit` updates `SceneStore`. `SceneBridge` patches by id (M2.6). Multi-select then **Group selection** passes member ids into `createGroupObjectsCommand`. Reparent: **Par** on the child, click the new parent row (or **Move to scene root**).

## Verification (real results)

- `node -v` → `v26.14.0`
- `pnpm install --frozen-lockfile` → Done in 678ms
- `pnpm turbo run typecheck lint test` → **15 successful, 15 total**
  - schema: **20** | core: **37** | editor: **10** | runtime: **40** | studio: **120**
- `pnpm --filter @motionforge/studio build` → built in 707ms
- `grep -r __motionforgeDev apps/studio/dist || true` → no output

## Incomplete / TODO

Owner manual checklist (not claimed here): Studio `http://localhost:5173` — rename, visibility, reparent, group (one undo), delete subtree, undo/redo each, viewport matches.

Do not start M2.10 (lights/cameras in hierarchy).

## Related docs

- `0023-m2-8-studio-executor.md`
- `decisions/0011-milestone-2-plan.md` (M2.9)

## Supersedes (if any)

None.