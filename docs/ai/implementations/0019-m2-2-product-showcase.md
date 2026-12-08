# 0019 – Product showcase v2 acceptance fixtures

Date: 2026-12-07 (updated 2026-12-08 — harness owner check)
Milestone / task: M2.2
Status: complete. The v1 fixture note below is superseded for the file at `scene.v1-export.json` by `0021-m2-6-strict-v1-migration.md` (2026-12-08): that path is now a real Milestone 1 Studio export, and the car draft lives at `invalid-v1-car-draft.json`.

## Objective

Ship decision 0011 acceptance fixtures: preserved v1 export, v2 target scene with palette `materials` and per-mesh `materialId`, and make `car.json` the canonical v2 showcase for Studio Open JSON.

## What was implemented

- `examples/product-showcase/scene.v1-export.json` — original v1 car export (migration tests).
- `examples/product-showcase/scene.v2-target.json` — schema v2 with platform/body/wheels/neon materials, fixed cylinder `heightSegments`, wheel/neon rotations, directional pose, point `distance`/`decay`.
- `examples/product-showcase/car.json` — copy of v2 target for owner workflow.
- Core fixture tests: migration from v1 export, v2 validation, roundtrip, `car.json` is v2.
- Runtime acceptance test: `buildScene(scene.v2-target.json)` asserts mesh colors/emissive, wheel material sharing, and neon torus segment parameters.
- `core-roundtrip.test.ts` migration sample reads `scene.v1-export.json` (not `car.json`).

### 2026-12-08 harness fixes (owner check)

1. **Neon torus faceting (~12 sides):** not a runtime swap bug. Schema v2 and `GeometryFactory` follow Three.js `TorusGeometry(radius, tube, radialSegments, tubularSegments)` where **`radialSegments` = around the tube cross-section** and **`tubularSegments` = around the major ring** (`packages/runtime/src/geometry-factory.ts`). The acceptance JSON had **`radialSegments: 64`** and **`tubularSegments: 12`**, so the ring had only 12 major segments. Fixed in `car.json` / `scene.v2-target.json`: **`radialSegments: 12`**, **`tubularSegments: 64`**. `scene.v1-export.json` unchanged (historical v1 export).

2. **Dark metallic car:** high metalness without an environment map (KI-014). Owner-approved lower-metalness palette in v2 fixtures (neon unchanged).

3. **Tests:** `geometry-and-groups.test.ts` — torus segment mapping via `TorusGeometry.parameters` plus crest-vertex count along the ring (`tubularSegments + 1`); total vertex count `(radial+1)*(tubular+1)` (symmetric under swap, so crest count is the swap detector). M2.3 only asserted `instanceof TorusGeometry` and `rotation.x`, not segment semantics.

## Files created or modified

- `examples/product-showcase/scene.v1-export.json` – v1 export fixture
- `examples/product-showcase/scene.v2-target.json` – v2 acceptance document
- `examples/product-showcase/car.json` – canonical v2 showcase
- `packages/core/src/__tests__/product-showcase-fixtures.test.ts` – migrate/validate/roundtrip
- `packages/core/src/__tests__/core-roundtrip.test.ts` – v1 export path for migration test
- `packages/runtime/src/__tests__/product-showcase-acceptance.test.ts` – build + material + torus params
- `packages/runtime/src/__tests__/geometry-and-groups.test.ts` – torus segment mapping test

## How it works (key design, data flow)

- Owner opens `car.json` → `deserializeScene` (v2, no migration) → `buildScene` → `MaterialRegistry` applies palette.
- Regression: load `scene.v1-export.json` → loose v1→v2 migration still produces valid v2 (meshes use `material-default` until hand-authored v2).

**Neon ring torus (document fields):**

```json
"geometry": {
  "type": "torus",
  "radius": 3.8,
  "tube": 0.035,
  "radialSegments": 12,
  "tubularSegments": 64
}
```

**Runtime mapping:** `new TorusGeometry(radius, tube, radialSegments, tubularSegments)` — same argument order as Three.js.

Palette (owner-approved 2026-12-08):

| id | role | color | metalness | roughness | emissive |
|----|------|-------|-----------|-----------|----------|
| `material-platform` | platform | `#2a3350` | 0.15 | 0.5 | — |
| `material-car-body` | body/cabin | `#3a4a7a` | 0.2 | 0.4 | — |
| `material-wheel` | wheels | `#15151c` | 0.1 | 0.7 | — |
| `material-neon` | torus ring | `#176bff` | 0 | 0.4 | `#176bff`, intensity 2.5 |

## Public APIs / types added

None (fixtures and tests only).

## Dependencies added (exact versions)

None.

## Verification (real results)

- `pnpm turbo run typecheck lint test` (2026-12-08): **Tasks: 12 successful, 12 total**; studio lint: 1 existing `react-hooks/exhaustive-deps` warning in `SceneBridge.tsx`.
- `@motionforge/schema`: 20 tests.
- `@motionforge/core`: 30 tests.
- `@motionforge/runtime`: 34 tests (includes torus segment test).
- `@motionforge/studio`: 93 tests.

## Incomplete / TODO

- **M2.6+** — inspector edits for materials/lights/cameras; finer SceneBridge patches (KI-012).
- **Environment / IBL** — metallic materials without env map stay limited (KI-014).

## Related docs (decisions, earlier implementations)

- `decisions/0011-milestone-2-plan.md`
- `0015-m2-1-schema-v2.md`, `0016-m2-3-runtime-geometry-groups.md`, `0018-m2-4-runtime-materials.md`
- `KNOWN_ISSUES.md` KI-014

## Supersedes (if any)

None.