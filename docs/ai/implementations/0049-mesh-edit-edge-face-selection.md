# 0049 – Mesh edit edge and face selection

Date: 2026-12-09
Milestone / task: M6.B #13–#14 (MVP v1.0)
Status: complete

## Objective

Vertex, edge, and face submodes in mesh edit with viewport picking and inspector counts (README MVP items 13–14).

## What was implemented

- **Selection submodes:** Vertex (default), Edge, Face — toolbar buttons after **Mesh edit**, shortcuts `1` / `2` / `3`.
- **Edge pick:** Screen-space distance to welded edge segments (position-key topology); edge wire overlay with selection highlight.
- **Face pick:** Raycast on edit target mesh (enabled only in face mode); semi-transparent highlight on selected triangles.
- **Store:** `selectionMode`, `selectedEdgeKeys`, `selectedFaceIndices`; switching submode clears other selections.
- **Vertex nudge:** Arrow keys apply only in vertex submode.

## Files created or modified

- `apps/studio/src/mesh-edit/mesh-edit-topology.ts` (+ test)
- `apps/studio/src/viewport/mesh-edit-edge-pick.ts`, `mesh-edit-face-pick.ts` (+ edge pick test)
- `apps/studio/src/viewport/MeshEditOverlay.tsx`
- `apps/studio/src/stores/mesh-edit-store.ts` (+ test)
- `apps/studio/src/components/MeshEditSubmodeToolbar.tsx`, `ViewportToolbar.tsx`
- `apps/studio/src/components/inspector/InspectorMeshEditSection.tsx`
- `apps/studio/src/hooks/use-mesh-edit-shortcuts.ts`
- `apps/studio/src/constants/ui.ts`
- `apps/studio/src/mesh-edit/mesh-edit-vertex-move.ts` (shared epsilon)
- `apps/studio/src/actions/mesh-edit-geometry.ts`

## Verification (real results)

- typecheck: `pnpm --filter @motionforge/studio typecheck` exit 0
- tests: `@motionforge/studio` 216 passed

## Incomplete / TODO

- Move/edit selected edges or faces; extrude/delete; vertex drag gizmo.
- Edge/face transforms coalesced into geometry commands.

## Related docs

- `decisions/0018-release-mvp-v1-scope.md`
- `implementations/0045-viewport-multiselect-mesh-edit.md`
- `implementations/0047-mesh-edit-double-sided-preview.md`