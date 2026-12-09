# 0044 – Milestone 6 snap to objects and pivot

Date: 2026-12-09
Milestone / task: M6.A snap to other objects · pivot point controls
Status: complete

## Objective

Ship README items **snap to other objects** and **pivot point controls** (editor metadata + move gizmo placement).

## What was implemented

- Schema optional **`pivotOffset`** (`vec3`) on scene objects (v2 base + v4).
- Editor command **`setPivotOffset`** with undo; omits field when null/zero.
- Viewport **Snap obj** toggle: on translate release, snap each world axis to another unlocked object’s origin within **0.5** units (can combine with grid **Snap**).
- Inspector **Pivot** section: **Origin** clears offset; **Center** sets offset to local mesh bounding-box center.
- Move gizmo uses a **pivot proxy** when `pivotOffset` is set (translate mode only); rotate/scale stay at object origin.

## Files created or modified

- `packages/schema/src/scene-schema-v2.ts`, `scene-schema.ts`
- `packages/editor/src/command-types.ts`, `create-command.ts`, `apply-command.ts`, `payload-equal.ts`, `index.ts`, `create-pivot-offset-command.test.ts`
- `apps/studio/src/stores/viewport-store.ts`, `constants/ui.ts`, `components/TransformModeToolbar.tsx`
- `apps/studio/src/transform/snap-transform.ts`, `snap-objects.ts`, `transform-commit-guard.ts` (+ tests)
- `apps/studio/src/viewport/pivot-transform.ts`, `EditorTransformControls.tsx`
- `apps/studio/src/actions/pivot-offset-edits.ts`, `components/inspector/InspectorPivotSection.tsx`, `InspectorObjectPanel.tsx`

## How it works (key design, data flow)

- **Snap obj:** `readWorldPosition` → per-axis nearest foreign origin within threshold → `localTransformWithWorldPosition` → existing transform commit.
- **Pivot:** `pivotOffset` is local-space gizmo anchor; proxy tracks pivot world position; drag updates mesh transform so pivot follows gizmo. Runtime ignores `pivotOffset` (studio-only).

## Public APIs / types added

- `createSetPivotOffsetCommand`, `SetPivotOffsetCommand` (`@motionforge/editor`)
- `setObjectPivotToOrigin`, `setObjectPivotToMeshCenter` (Studio)

## Dependencies added (exact versions)

- None

## Verification (real results)

- typecheck: `pnpm -w exec tsc --noEmit -p apps/studio/tsconfig.json` exit 0
- lint: not run
- tests: `@motionforge/editor` 16 passed; `@motionforge/studio` 199 passed
- manual check: not run in browser this session

## Incomplete / TODO

- Pivot for rotate/scale about custom pivot; export semantics for `pivotOffset` if needed later.

## Related docs

- `implementations/0042-milestone-6-snap-and-lock.md`
- `implementations/0043-milestone-6-align-distribute.md`