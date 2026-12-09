# 0051 – Mesh edit vertex drag gizmo

Date: 2026-12-09
Milestone / task: M6.B #15 partial (MVP v1.0)
Status: complete

## Objective

Move selected mesh vertices with the viewport translate gizmo while mesh edit is in vertex mode (MVP alternative to arrow-only nudge).

## What was implemented

- **`MeshEditVertexGizmo`:** Separate `TransformControls` attached to a proxy at the selection centroid (child of the edit mesh).
- Active when mesh edit + **Vertex** + toolbar **Move** + at least one selected vertex.
- Drag applies welded translation from drag baseline; `setGeometry` commits coalesce during drag.
- Respects **World** / **Local** transform space from the toolbar.

## Files created or modified

- `apps/studio/src/viewport/MeshEditVertexGizmo.tsx`
- `apps/studio/src/viewport/ViewportCanvas.tsx`
- `apps/studio/src/mesh-edit/mesh-edit-vertex-centroid.ts` (+ test)
- `apps/studio/src/mesh-edit/mesh-edit-vertex-move.ts` (`translateBufferPositionsVertices`)
- `apps/studio/src/constants/ui.ts`

## Verification (real results)

- typecheck: `pnpm --filter @motionforge/studio typecheck` exit 0
- tests: `@motionforge/studio` 221 passed

## Incomplete / TODO

- Rotate/scale selected geometry; edge/face move; extrude distance slider.

## Related docs

- `implementations/0050-mesh-edit-extrude-delete.md`
- `decisions/0018-release-mvp-v1-scope.md`