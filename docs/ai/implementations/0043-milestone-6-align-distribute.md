# 0043 – Milestone 6 alignment and distribution

Date: 2026-12-09
Milestone / task: M6.A object alignment and distribution
Status: complete

## Objective

Ship README item **object alignment and distribution**: align multiple selected object origins on world X/Y/Z (min/center/max), and distribute evenly along an axis.

## What was implemented

- Editor command **`applyObjectTransforms`** — one undo step for multiple `setTransform` changes.
- Studio computes targets from **world-space** origins via the live viewport `SceneHandle`, then writes document-local transforms.
- Hierarchy **Align** menu: nine align actions + distribute X/Y/Z; skips **locked** objects; requires ≥2 unlocked selections.

## Files created or modified

- `packages/editor/src/command-types.ts`, `apply-command.ts`, `create-object-transforms-command.ts`, `payload-equal.ts`, `index.ts`
- `packages/editor/src/create-object-transforms-command.test.ts`
- `apps/studio/src/alignment/align-math.ts`, `world-transform.ts`, `align-math.test.ts`
- `apps/studio/src/actions/align-distribute.ts`
- `apps/studio/src/components/HierarchyAlignMenu.tsx`, `HierarchyPanel.tsx`
- `apps/studio/src/constants/ui.ts`

## How it works (key design, data flow)

- Align: collect world axis values → `alignTargetScalar` → set each object’s world position on that axis → `worldToLocal` → `applyObjectTransforms`.
- Distribute: sort on axis → equal spacing from min to max world coordinate (endpoints fixed).

## Public APIs / types added

- `createApplyObjectTransformsCommand`, `ApplyObjectTransformsCommand` (`@motionforge/editor`)
- `alignHierarchyObjects`, `distributeHierarchyObjects` (Studio)

## Dependencies added (exact versions)

- None

## Verification (real results)

- typecheck: `pnpm --filter @motionforge/studio typecheck` exit 0
- lint: not run
- tests: `@motionforge/editor` 15 passed; `@motionforge/studio` 197 passed
- manual check: not run in browser this session

## Incomplete / TODO

- Snap to other objects, pivot, bounding-box alignment (currently origins only).

## Related docs

- `implementations/0042-milestone-6-snap-and-lock.md`
- `decisions/0017-product-roadmap-milestones-6-14.md`

## Supersedes

- None