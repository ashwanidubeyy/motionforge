# 0009 – Object selection (editor state, picking, highlight)

Date: 2026-12-07
Status: accepted

## Context

M1.15 adds viewport and hierarchy selection without transform gizmo (M1.16). Runtime shares one `MeshStandardMaterial` across meshes.

## Decision

1. **SelectionStore (Zustand):** `selectedObjectId`, `select`, `clear`. Never written to `SceneDocument` or serialization.
2. **ID mapping:** Pure `findDocumentObjectId(object3D)` walks `userData.motionforgeId` on ancestors.
3. **Picking:** `onClick` on the document `primitive` in `SceneBridge`; `stopPropagation` on hit; `Canvas.onPointerMissed` clears. R3F suppresses `onClick` when pointer movement exceeds its internal threshold (default **2px** between down/up), which is intended to avoid treating **drei `OrbitControls`** drags as clicks — **orbit-versus-click is verified manually by the user** (M1.15 checklist); no per-frame handlers.
4. **Highlight:** Editor-only `BoxHelper` on a sibling `group` in the Canvas (not in `SceneHandle`). Color from `--color-editor-selection`. Imperative `SelectionHighlight` subscribes via `store.subscribe` (no selection hook in `SceneBridge` / document scene). `invalidate()` on change (demand frameloop).
5. **Document sync:** `bindSelectionDocumentSync` clears selection when the id disappears from the document; keeps selection when the same id is updated or replaced in the handle via patch/rebuild.
6. **Hierarchy:** `role="tree"` / `treeitem`, per-row Zustand selector on `selectedObjectId === objectId`. Global Escape (non-input) clears selection.

## Consequences

- M1.16 gizmo attaches to the same selection store.
- Overlap picking uses R3F raycast order (nearest mesh receives the event first).