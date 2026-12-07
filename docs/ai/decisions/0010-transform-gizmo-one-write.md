# 0010 – Transform gizmo: one write per drag

Date: 2026-12-07
Status: accepted

## Context

M1.16A adds Drei/three `TransformControls` for translate/rotate/scale. M2 will wrap document edits as undo steps.

## Decision

1. **Single write on drag end:** During drag, only the selected `Object3D` mutates; `objectChange` calls `invalidate()` and refreshes the selection outline. On `mouseUp`, `handleTransformDragEnd` → `commitTransform` → `setDocument` **once** if the transform changed. No writes on `no-change`.
2. **Path:** `commitTransform` uses core `setObjectTransform`; `applyCommitTransformResult` is the only `setDocument` entry for gizmo commits (same layer as `addPrimitiveFromToolbar`).
3. **Validation guard:** Invalid scale/NaN/Infinity → revert object to last document transform, show `ViewportFeedbackBanner` message; no silent failures.
4. **Orbit vs gizmo:** `dragging-changed` and `mouseDown` on `TransformControls` set `OrbitControls.enabled = false`; re-enabled on end. **Verified manually by the user.**
5. **Pointer missed:** `isGizmoPointerActive()` skips `Canvas.onPointerMissed` while the gizmo captures the pointer so handles do not deselect. **Verified manually by the user.**
6. **Post-commit sync:** Bridge `updateTransform` applies the same values already on the mesh — no extra rebuild when only transform diffs.

## Consequences

- `moveObject` removed from DEV hook; use the gizmo instead.
- M2 command wraps `commitTransform` + `applyCommitTransformResult` as one undo step.