# 0019 – Product showcase v2 acceptance fixtures

Date: 2026-12-07
Milestone / task: M2.2
Status: complete

## Objective

Ship decision 0011 acceptance fixtures: preserved v1 export, v2 target scene with palette `materials` and per-mesh `materialId`, and make `car.json` the canonical v2 showcase for Studio Open JSON.

## What was implemented

- `examples/product-showcase/scene.v1-export.json` — original v1 car export (migration tests).
- `examples/product-showcase/scene.v2-target.json` — schema v2 with platform/body/wheels/neon materials, fixed cylinder `heightSegments`, wheel/neon rotations, directional pose, point `distance`/`decay`.
- `examples/product-showcase/car.json` — copy of v2 target for owner workflow.
- Core fixture tests: migration from v1 export, v2 validation, roundtrip, `car.json` is v2.
- Runtime acceptance test: `buildScene(scene.v2-target.json)` asserts mesh colors/emissive and shared wheel material.
- `core-roundtrip.test.ts` migration sample reads `scene.v1-export.json` (not `car.json`).

## Files created or modified

- `examples/product-showcase/scene.v1-export.json` – v1 export fixture
- `examples/product-showcase/scene.v2-target.json` – v2 acceptance document
- `examples/product-showcase/car.json` – canonical v2 showcase
- `packages/core/src/__tests__/product-showcase-fixtures.test.ts` – migrate/validate/roundtrip
- `packages/core/src/__tests__/core-roundtrip.test.ts` – v1 export path for migration test
- `packages/runtime/src/__tests__/product-showcase-acceptance.test.ts` – build + material asserts

## How it works (key design, data flow)

- Owner opens `car.json` → `deserializeScene` (v2, no migration) → `buildScene` → `MaterialRegistry` applies palette.
- Regression: load `scene.v1-export.json` → loose v1→v2 migration still produces valid v2 (meshes use `material-default` until hand-authored v2).

Palette IDs (decision 0011):

| id | role | color | metalness | roughness | emissive |
|----|------|-------|-----------|-----------|----------|
| `material-platform` | platform | `#1b2030` | 0.6 | 0.35 | — |
| `material-car-body` | body/cabin | `#2a3150` | 0.8 | 0.25 | — |
| `material-wheel` | wheels | `#0a0a0f` | 0.1 | 0.8 | — |
| `material-neon` | torus ring | `#176bff` | 0 | 0.4 | `#176bff`, intensity 2.5 |

## Public APIs / types added

None (fixtures and tests only).

## Dependencies added (exact versions)

None.

## Verification (real results)

- `pnpm turbo run typecheck lint test`: **12/12** pass (studio lint: 1 existing `react-hooks/exhaustive-deps` warning in `SceneBridge.tsx`).
- `@motionforge/core`: 30 tests (includes `product-showcase-fixtures.test.ts`).
- `@motionforge/runtime`: 33 tests (includes `product-showcase-acceptance.test.ts`).
- `@motionforge/studio`: 93 tests.

## Incomplete / TODO

- **M2.6+** — inspector edits for materials/lights/cameras; finer SceneBridge patches (KI-012).

## Related docs (decisions, earlier implementations)

- `decisions/0011-milestone-2-plan.md`
- `0015-m2-1-schema-v2.md`, `0018-m2-4-runtime-materials.md`

## Supersedes (if any)

None.