# 0029 – M2.14 toolbar cylinder, torus, point, and spot lights

Date: 2026-12-08
Milestone / task: M2.14
Status: complete

## Objective

Add Studio toolbar actions to create cylinder and torus meshes plus point and spot lights through `@motionforge/editor` commands and `executeSceneCommand` (undo/redo and autosave).

## What was implemented

- Extended `@motionforge/core` `PrimitiveKind` with `cylinder` and `torus`; added `createLightObject` for `point` and `spot` defaults that validate as schema v2.
- Studio `ViewportToolbar` buttons for all four kinds; `addLightFromToolbar` mirrors the primitive executor path via `createAddLightCommand`.
- Placement: cylinder Y-up at `y = 0.5`; torus flat ring with `rotation.x = π/2` at `y = 0.2`.
- Tests for schema validity, toolbar wiring, and undo per kind.

## Files created or modified

- `packages/core/src/scene-factory.ts` – cylinder/torus geometry, `createLightObject`, `ToolbarLightKind`
- `packages/core/src/index.ts` – exports
- `apps/studio/src/actions/create-light.ts` – toolbar light path
- `apps/studio/src/actions/primitive-naming.ts`, `primitive-placement.ts` – names and transforms
- `apps/studio/src/components/ViewportToolbar.tsx`, `constants/ui.ts` – UI buttons
- `apps/studio/src/actions/create-primitive.test.ts`, `create-light.test.ts`, `scene-command-executor.test.ts`, `ViewportToolbar.test.tsx`

## How it works (key design, data flow)

Toolbar click → `createPrimitiveObject` / `createLightObject` → `createAddObjectCommand` / `createAddLightCommand` → `executeSceneCommand` → history + `applyDocumentEdit` + autosave. Viewport sync stays on existing id-patch diff path.

## Public APIs / types added

- `ToolbarLightKind`, `createLightObject` in `@motionforge/core`
- `addLightFromToolbar` in Studio

## Dependencies added (exact versions)

None.

## Verification (real results)

- `node -v`: v26.14.0
- `pnpm install --frozen-lockfile`: success
- `pnpm turbo run typecheck lint test`: 15/15 tasks; schema 20, core 37, editor 10, runtime 40, studio **164** tests
- `pnpm --filter @motionforge/studio build`: success
- `grep -r __motionforgeDev apps/studio/dist`: no matches
- Manual: owner checklist pending (add each from toolbar, viewport/hierarchy/helpers, undo/redo)

## Incomplete / TODO

- Owner manual M2.14 browser checklist.

## Related docs (decisions, earlier implementations)

- `decisions/0011-milestone-2-plan.md` (M2.14)
- `0023-m2-8-studio-executor.md`, `0028-m2-13-localstorage-autosave.md`

## Supersedes (if any)

None.