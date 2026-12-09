# 0050 – Mesh edit extrude and delete

Date: 2026-12-09
Milestone / task: M6.B #16 #22 (MVP v1.0)
Status: complete

## Objective

Single-step face extrude and delete selected geometry (vertex / edge / face modes) with undo via `setGeometry`.

## What was implemented

- **Extrude (face mode):** Adds top cap + side skirts per selected triangle; default distance `0.25` units; inspector **Extrude faces** or **E**.
- **Delete:** Face mode drops selected triangles; edge mode drops triangles on selected edges; vertex mode drops triangles incident on selected vertices (coincident weld).
- Commands commit through `commitInspectorGeometry`; selection cleared after success.
- Shortcuts: **Backspace** / **Delete** for delete.

## Files created or modified

- `apps/studio/src/mesh-edit/mesh-edit-buffer-ops.ts` (+ test)
- `apps/studio/src/actions/mesh-edit-ops.ts`
- `apps/studio/src/components/inspector/InspectorMeshEditSection.tsx`
- `apps/studio/src/hooks/use-mesh-edit-shortcuts.ts`
- `apps/studio/src/mesh-edit/mesh-edit-vertex-move.ts` (export weld helper)
- `apps/studio/src/constants/ui.ts`

## Verification (real results)

- typecheck: `pnpm --filter @motionforge/studio typecheck` exit 0
- tests: `@motionforge/studio` 220 passed

## Incomplete / TODO

- Extrude distance UI; inset/bevel; cannot delete every triangle (empty mesh rejected).
- Vertex drag gizmo for move (next M6 MVP).

## Related docs

- `implementations/0049-mesh-edit-edge-face-selection.md`
- `decisions/0018-release-mvp-v1-scope.md`