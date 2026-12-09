# 0046 – Mesh vertex move and object collections

Date: 2026-12-09
Milestone / task: M6.B #15 (partial) · M6.E #36
Status: complete (scoped slice)

## Objective

Ship roadmap **A** (move selected mesh vertices with undo) and **B** (object collections) on top of the mesh edit and schema foundations started in the same effort.

## What was implemented

- **Buffer mesh geometry:** `MeshGeometry` variant `{ type: "buffer", positions }`; runtime builds `BufferGeometry` with recomputed normals; v4 document `collections` record and optional `collectionId` on objects.
- **Bake on mesh edit enter:** Primitives convert to buffer geometry via viewport mesh positions, committed with `setGeometry` (undoable).
- **Vertex move:** In mesh edit with vertices selected, arrow keys nudge positions in local mesh space (toolbar **Move** mode; Alt+↑/↓ for Y; Shift = larger step). Each nudge coalesces through existing `setGeometry` command coalescing.
- **Collections:** Editor commands `addCollection`, `renameCollection`, `deleteCollection`, `setObjectCollection`. Hierarchy **Collections** section (new/rename/delete). Inspector assign dropdown. Hierarchy rows show `[collection]` tag.

## Files created or modified

- `packages/schema` — buffer geometry, `collections`, `collectionId`, export `SceneCollection`, migration v3→v4 `collections: {}`
- `packages/editor` — collection command types, apply layer, `create-collection-commands.ts`, tests
- `packages/runtime` — `geometry-factory` buffer branch
- `apps/studio` — `mesh-edit/*`, `actions/mesh-edit-geometry.ts`, `collection-edits.ts`, overlay geometry sync, keyboard nudge guard, `HierarchyCollectionsSection`, `InspectorCollectionSection`, UI strings

## Verification (real results)

- typecheck: `pnpm exec tsc --noEmit` in `apps/studio` exit 0
- tests: `@motionforge/editor` 17 passed; `@motionforge/studio` 208 passed

## Incomplete / TODO

- Mesh edit rotate/scale vertices; edges/faces; viewport gizmo for vertices.
- Collections: hierarchy drag-to-assign, filter tree by collection, multi-select bulk assign from toolbar.

## Related docs

- `implementations/0045-viewport-multiselect-mesh-edit.md`
- `decisions/0017-product-roadmap-milestones-6-14.md`