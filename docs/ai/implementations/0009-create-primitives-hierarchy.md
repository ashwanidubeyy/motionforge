# 0009 – Create primitives toolbar and hierarchy (M1.14)

Date: 2026-12-07
Milestone / task: M1 – step 14
Status: partial — **implemented, awaiting manual verification**

## Objective

Add Sphere/Cube/Plane from the Studio UI; show a read-only hierarchy from the document. No selection, delete, rename, or undo (M1.15 / M2).

## What was implemented

- `ViewportToolbar` above the viewport (focusable buttons, i18n strings in `constants/ui.ts`, design tokens).
- `addPrimitiveFromToolbar` → `createPrimitiveInDocument` → core `addObjectToScene` + `SceneStore.setDocument`.
- Unique names (`Sphere`, `Sphere 2`, …) in `primitive-naming.ts` with tests.
- Placement: sphere/cube at `y=0.5`, plane flat with `rotation.x = -π/2` (`primitive-placement.ts`).
- `HierarchyPanel` nested by `parentId`, Zustand selector on document only.
- M1.13 gap: runtime patch API tests; DEV `checkSync()` on `__motionforgeDev`.

## Files created or modified

- `apps/studio/src/actions/create-primitive.ts` – single document write path
- `apps/studio/src/actions/primitive-naming.ts`, `primitive-placement.ts`
- `apps/studio/src/components/ViewportToolbar.tsx`, `HierarchyPanel.tsx`, `CenterColumn.tsx`
- `apps/studio/src/constants/ui.ts` – toolbar + hierarchy strings
- `apps/studio/src/dev/check-sync.ts`, `motionforge-dev-hook.ts`
- `packages/runtime/src/__tests__/scene-handle-patch.test.ts`
- Tests: `create-primitive.test.ts`, `ViewportToolbar.test.tsx`, `HierarchyPanel.test.tsx`

## How it works (key design, data flow)

Toolbar click → `addPrimitiveFromToolbar(kind)` builds mesh via `createPrimitiveObject`, merges with `addObjectToScene`, validates, `setDocument`. `SceneBridge` diffs and patches viewport; `invalidate()` path unchanged.

## Public APIs / types added

- `addPrimitiveFromToolbar(kind)` (studio actions)
- `checkDocumentHandleSync` / dev `checkSync()`

## Dependencies added (exact versions)

- `@testing-library/user-event@14.6.1` (studio devDep)

## Verification (real results)

- typecheck: pass (turbo, all packages)
- lint: pass (turbo)
- tests: schema 14, core 23, runtime **16**, studio **16** — all pass
- `node -v`: v26.14.0
- `pnpm install --frozen-lockfile`: OK
- studio build: OK (~721ms)
- `grep -r __motionforgeDev apps/studio/dist`: **zero matches**

## Incomplete / TODO

- Manual browser verification (checklist in session s13 handoff).
- Undo (M2), persistence UI (M1.16).

## Related docs

- `decisions/0008-primitive-create-path-and-plane-orientation.md`
- `implementations/0008-document-viewport-bridge.md`