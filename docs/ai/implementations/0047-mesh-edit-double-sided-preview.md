# 0047 – Mesh edit double-sided preview

Date: 2026-12-09
Milestone / task: M6.B mesh edit UX
Status: complete

## Objective

While mesh edit is active, draw the edited mesh **double-sided** so holes and inverted faces are visible from both sides. Export/runtime materials stay single-sided.

## What was implemented

- Cloned mesh material in the viewport during mesh edit (`side: DoubleSide`), disposed on exit.
- Re-applies after `setGeometry` rebuilds swap the Three.js mesh.
- `exitMeshEditMode()` helper used from lifecycle hooks (selection / playback / preview).
- `MeshEditMaterialPreview` R3F component on `ViewportCanvas`.

## Files created or modified

- `apps/studio/src/viewport/mesh-edit-material-preview.ts`
- `apps/studio/src/viewport/MeshEditMaterialPreview.tsx`
- `apps/studio/src/viewport/ViewportCanvas.tsx`
- `apps/studio/src/actions/mesh-edit.ts`, `hooks/use-mesh-edit-lifecycle.ts`
- `apps/studio/src/constants/ui.ts`

## Verification (real results)

- typecheck: `pnpm exec tsc --noEmit` in `apps/studio` exit 0
- tests: `@motionforge/studio` vitest: 211 passed

## Incomplete / TODO

- Multi-material meshes (material array) not supported.
- Vertex drag gizmo (next mesh edit slice).

## Related docs

- `implementations/0046-mesh-vertex-move-collections.md`
- `KNOWN_ISSUES.md` KI-018