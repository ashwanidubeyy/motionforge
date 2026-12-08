# 0026 – M2.11 Inspector transform and geometry

Date: 2026-12-08
Milestone / task: M2.11
Status: complete (owner verified 2026-12-08)

## Objective

Right-hand Inspector for selected scene objects: transform (position, rotation shown in degrees, scale) and mesh geometry parameters. Commits on blur or Enter via editor commands. Tailwind only.

## What was implemented

- `InspectorPanel` wired into `EditorShell` with transform and geometry sections for `kind: "object"` meshes and groups (geometry only on meshes).
- Degree/radian boundary: display degrees; document stays radians; blur with unchanged formatted text does not emit a command.
- `commitInspectorTransform` / `commitInspectorGeometry` validate (schema via `validateSceneDocument` for geometry) and route through `executeSceneCommand`.
- Deferred placeholders for light/camera selection until M2.12.

## Files created or modified

- `apps/studio/src/components/InspectorPanel.tsx` – panel UI
- `apps/studio/src/components/inspector/InspectorNumberField.tsx` – commit-on-blur/Enter fields
- `apps/studio/src/inspector/angle-units.ts` – degree formatting and parsing
- `apps/studio/src/inspector/geometry-equal.ts` – geometry equality
- `apps/studio/src/actions/inspector-edits.ts` – command dispatch
- `apps/studio/src/constants/ui.ts` – inspector strings
- `apps/studio/src/components/EditorShell.tsx` – mount panel
- Tests: `InspectorPanel.test.tsx`, `inspector-edits.test.ts`, `angle-units.test.ts`

## How it works (key design, data flow)

1. Selection + document object drive controlled field display; local input text while focused.
2. Blur/Enter: skip if text matches formatted document value; else parse, validate, `createSetTransformCommand` or `createSetGeometryCommand`, `executeSceneCommand` → `applyDocumentEdit`.
3. Rotation commit converts parsed degrees to radians before `commitTransform`.

## Public APIs / types added

None exported outside Studio; `commitInspectorTransform`, `commitInspectorGeometry` are Studio actions.

## Dependencies added (exact versions)

None.

## Verification (real results)

- `node -v`: v26.14.0
- `pnpm install --frozen-lockfile`: OK
- `pnpm turbo run typecheck lint test`: 15/15 tasks OK — schema 20, core 37, runtime 40, editor 10, studio **141** tests (was 131)
- `pnpm --filter @motionforge/studio build`: OK
- `grep -r __motionforgeDev apps/studio/dist`: no matches

## Incomplete / TODO

- M2.12: materials, lights, cameras, background in Inspector.
- Sliders not implemented (numeric fields only).

## Related docs (decisions, earlier implementations)

- `decisions/0011-milestone-2-plan.md` (M2.11)
- `implementations/0025-m2-10-selection-lights-cameras.md`
- `implementations/0023-m2-8-studio-executor.md`

## Manual checklist (owner)

1. Select a mesh; edit position X, rotation Y (degrees), scale; confirm viewport updates.
2. Undo/redo each edit.
3. Change box width or cylinder height; undo.
4. Select object with rotation.x = π/2 in JSON; Inspector shows 90; blur without edit does not dirty history.

## Supersedes (if any)

None.