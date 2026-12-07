# 0016 – Runtime cylinder, torus, and groups

Date: 2026-12-07
Milestone / task: M2.3
Status: complete

## Objective

Build cylinder and torus meshes from document fields, support `group` objects with correct parenting, and dispose geometry on replace/remove.

## What was implemented

- `GeometryFactory`: `CylinderGeometry` and `TorusGeometry` mapped from schema fields (Torus segment names match Three.js).
- `ObjectFactory.createGroup` for document groups.
- `buildScene` creates meshes and groups in hierarchy order; `linkGroup` attaches groups like meshes.
- `validateSceneForBuild` no longer rejects cylinder, torus, or group (point/spot lights still M2.5).

## Files created or modified

- `packages/runtime/src/geometry-factory.ts`
- `packages/runtime/src/object-factory.ts`
- `packages/runtime/src/scene-manager.ts`
- `packages/runtime/src/scene-handle.ts` (`linkGroup`)
- `packages/runtime/src/build-validation.ts`
- `packages/runtime/src/__tests__/geometry-and-groups.test.ts`

## How it works (key design, data flow)

Parents resolve through `document.parentId` → `objects` map → `attachToParent` (scene root or another mesh/group). Wheel/cabin parenting on the car uses mesh-as-parent (not groups). `replaceObject` still disposes the previous mesh geometry via `ResourceManager`.

## Public APIs / types added

- `RuntimeSceneHandle.linkGroup` (used by `buildScene`; not on exported `SceneHandle` interface).

## Dependencies added (exact versions)

None.

## Verification (real results)

- `pnpm turbo run typecheck lint test`: **12/12** tasks successful
- `@motionforge/runtime` tests: **20** passed (includes `geometry-and-groups.test.ts`)
- Showcase: migrated `car.json` builds **8 meshes** when point lights omitted; full car still blocked on point lights until **M2.5**

## Incomplete / TODO

- **M2.5** point/spot lights for full car viewport build.
- **M2.4** per-`materialId` materials (still default gray).
- Studio incremental diff still full-rebuilds when document contains groups (`diff-scenes`).

## Related docs (decisions, earlier implementations)

- `decisions/0011-milestone-2-plan.md` (M2.3)
- `implementations/0015-m2-1-schema-v2.md`

## Supersedes (if any)

None.