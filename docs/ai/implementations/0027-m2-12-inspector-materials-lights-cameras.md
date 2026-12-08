# 0027 – M2.12 Inspector materials, lights, cameras, background

Date: 2026-12-08
Milestone / task: M2.12
Status: complete (awaiting owner review)

## Objective

Inspector controls for mesh materials (assignment + shared fields), lights, cameras, and scene background. Tailwind only. Commands via `executeSceneCommand` and coalesced transactions for sliders/color pickers.

## What was implemented

- **Material:** assignment `<select>`, color/emissive (hex text + color input), emissive intensity, roughness/metalness sliders (one undo per drag via transactions).
- **Light:** type-specific fields; spot `angle` in degrees; intensity/penumbra sliders use transactions.
- **Camera:** FOV/near/far, position/target, “Set as active camera”.
- **Scene:** background color always visible at bottom of Inspector.
- `inspector-edits.ts` extended; `scene-command-executor.ts` adds transaction helpers and `applyInspectorCommand`.

## Files created or modified

- `apps/studio/src/components/inspector/InspectorMaterialSection.tsx`
- `apps/studio/src/components/inspector/InspectorLightSection.tsx`
- `apps/studio/src/components/inspector/InspectorCameraSection.tsx`
- `apps/studio/src/components/inspector/InspectorSceneSection.tsx`
- `apps/studio/src/components/inspector/InspectorObjectPanel.tsx` (object transform/geometry from M2.11)
- `apps/studio/src/components/inspector/InspectorHexField.tsx`, `InspectorRangeField.tsx`, `InspectorSelectField.tsx`, `InspectorVec3Fields.tsx`
- `apps/studio/src/actions/inspector-edits.ts`, `scene-command-executor.ts`
- `apps/studio/src/inspector/hex-color.ts`
- `apps/studio/src/components/InspectorPanel.tsx`, `constants/ui.ts`
- Tests: `InspectorPanel.test.tsx`, `inspector-edits.test.ts`, `hex-color.test.ts`

## How it works (key design, data flow)

1. Text/number fields commit on blur/Enter through `commitInspector*` → `executeSceneCommand`.
2. Sliders and color pickers: `beginSceneTransaction` → repeated `runSceneTransactionStep` (via `applyInspectorCommand`) → `commitSceneTransaction` on pointer up.
3. Material **fields** edits update the shared material record (all meshes with that `materialId` update in the viewport).

## Public APIs / types added

Studio-only: `beginSceneTransaction`, `runSceneTransactionStep`, `commitSceneTransaction`, `rollbackSceneTransaction`, `applyInspectorCommand`, and `commitInspector*` for material/light/camera/background.

## Dependencies added (exact versions)

None.

## Verification (real results)

- `node -v`: v26.14.0
- `pnpm install --frozen-lockfile`: OK
- `pnpm turbo run typecheck lint test`: 15/15 — schema 20, core 37, runtime 40, editor 10, studio **148** tests (was 141)
- `pnpm --filter @motionforge/studio build`: OK
- `grep -r __motionforgeDev apps/studio/dist`: no matches

## Incomplete / TODO

- M2.13 autosave not started.
- DEV `setBackground` still exists (M2.16 removes hook).

## Related docs

- `decisions/0011-milestone-2-plan.md` (M2.12)
- `implementations/0026-m2-11-inspector-transform-geometry.md`

## Manual checklist (owner)

1. Select mesh → change material color; confirm shared wheels update if same material.
2. Select directional light → change intensity (slider) → one undo restores previous.
3. Select camera → edit FOV; set active camera.
4. Edit scene background (bottom section) → viewport clear color updates; undo.

## Supersedes (if any)

None.