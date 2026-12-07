# 0011 – Transform controls (M1.16A)

Date: 2026-12-07
Milestone / task: M1 – step 16A
Status: partial — **implemented, awaiting manual verification**

## Objective

Move/rotate/scale selected object via gizmo; one document write per completed drag. No undo (M2), no save/load (16B).

## Implemented

- `EditorTransformControls` (imperative three.js control, store subscriptions)
- `commitTransform` / `handleTransformDragEnd` / `ViewportStore` modes
- `TransformModeToolbar` + W/E/R shortcuts
- Outline `update()` on document/transform refresh; gizmo `objectChange` refresh
- DEV hook: removed `moveObject`

## Manual-only (user)

- Live gizmo drag, orbit disabled during drag, no deselect on gizmo click, no hierarchy churn during drag, zero-scale revert UX.

## Verification (real results)

```
node -v → v26.14.0
pnpm install --frozen-lockfile → OK
schema 14, core 23, runtime 16, studio 55 — all pass
pnpm turbo run typecheck lint test → 12 successful
studio build → OK
grep __motionforgeDev apps/studio/dist → zero matches
```

Post-commit: bridge `updateTransform` only; mesh already has committed local transform.

## Bugfix (scale-through-zero console spam)

**Root cause:** The selection **BoxHelper** geometry (not the document mesh or gizmo). Each `objectChange` during scale drag called `BoxHelper.update()` while `TransformControls` could set **non-finite or zero scale**, poisoning the helper’s position attribute; the renderer then logged `computeBoundingSphere(): radius is NaN` every frame (same helper `uuid`). Primarily **during scale drag**; after revert the mesh was valid but the helper could stay poisoned without a rebuild.

**Fix:** `TRANSFORM_SCALE_DRAG_EPSILON` clamp on live object during drag; `safeUpdateBoxHelper` skips bad matrices / bad output; full outline **rebuild** after commit revert; sanitize on gizmo attach.

## Related

- `decisions/0010-transform-gizmo-one-write.md`