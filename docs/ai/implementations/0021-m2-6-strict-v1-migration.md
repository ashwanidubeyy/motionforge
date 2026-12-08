# 0021 – Strict v1 to v2 migration

Date: 2026-12-08
Milestone / task: M2.6 cleanup
Status: partial (code and automated checks done; owner still confirms gizmo, orbit, and the DevTools 404)

## Objective

Remove the loose v1→v2 migration. A document labelled schemaVersion 1 must pass the strict v1 schema before it is migrated. Keep the old car draft as a negative fixture. Clear the SceneBridge exhaustive-deps warning without disposing the viewport handle.

## What was implemented

- `examples/product-showcase/scene.v1-export.json` was still the car draft (cylinder, torus, point lights) at commit `737d087`. That file was moved to `examples/product-showcase/invalid-v1-car-draft.json`.
- The replacement is the Milestone 1 Studio download `~/Downloads/Untitled-Scene.json` (metadata name "Untitled Scene", created 2026-12-07). It is schemaVersion 1, has no `materials` key, and contains only a box mesh and a sphere mesh, plus ambient and directional lights. `validateSceneDocumentV1` accepts it.
- `migrateDocumentV1ToV2` validates with `validateSceneDocumentV1` and then runs the strict migration only. Failure returns `{ ok: false, errors }` and `SceneMigrationManager` stops with those errors. Meshes receive `material-default`. A directional light receives position `(5, 10, 7)` and target `(0, 0, 0)`.
- Removed the loose helpers and the unused schema constants `migratedPointLightDistance`, `migratedPointLightDecay`, and `migratedCylinderHeightSegments`.
- `deserializeScene("invalid-v1-car-draft.json")` fails. The first error is path `lights.light-blue.type`, message `Invalid discriminator value. Expected 'ambient' | 'directional'`.
- SceneBridge: the store subscription no longer reads `bridge.handle`. A separate effect copies it into `handleRef`. The subscription cleanup only unsubscribes. The lifecycle effect still does not dispose on cleanup.

## Files created or modified

- `examples/product-showcase/scene.v1-export.json` – real v1 Studio export
- `examples/product-showcase/invalid-v1-car-draft.json` – negative fixture (former car draft)
- `packages/core/src/migrations/migrate-v1-to-v2.ts` – strict migration only
- `packages/core/src/scene-migration-manager.ts` – surface v1 validation errors
- `packages/schema/src/material-defaults.ts` – drop unused loose-path constants
- `packages/schema/src/index.ts` – matching exports
- `packages/core/src/__tests__/product-showcase-fixtures.test.ts` – lossless v1→v2 check
- `packages/core/src/__tests__/core-roundtrip.test.ts` – real export migrates
- `packages/core/src/__tests__/migrate-v1-rejection.test.ts` – draft plus cylinder, torus, and point light
- `apps/studio/src/viewport/SceneBridge.tsx` – exhaustive-deps

## How it works (key design, data flow)

`deserializeScene` asks `SceneMigrationManager` to move version 1 to version 2. The step calls `validateSceneDocumentV1`. A valid v1 document is copied to v2 with the default material and directional pose. An invalid v1 document is not rewritten; the manager returns the v1 issue list, and `deserializeScene` returns that list.

## Public APIs / types added

None. Three schema constants that existed only for the loose path were removed.

## Dependencies added (exact versions)

None.

## Verification (real results)

- `node -v` → `v26.14.0`
- `pnpm install --frozen-lockfile` → lockfile up to date, Done in 873ms
- `pnpm turbo run typecheck lint test` → **12 successful, 12 total**
  - schema: typecheck pass, lint pass, **20** tests
  - core: typecheck pass, lint pass, **37** tests
  - runtime: typecheck pass, lint pass, **40** tests
  - studio: typecheck pass, lint pass with no warning output, **103** tests
- `pnpm --filter @motionforge/studio build` → built in 1.05s
- `grep -r __motionforgeDev apps/studio/dist || true` → no matches
- `wc -l docs/ai/MASTER_PROMPT.md` → **858**. `grep -c '^## '` → **16**. The file is the full engineering prompt (sections 1–16, from Project Identity through the Milestone 1 start task), not a stub.
- `git ls-files examples/product-showcase/ docs/ai/MASTER_PROMPT.md` listed `docs/ai/MASTER_PROMPT.md`, `car.json`, `invalid-v1-car-draft.json`, and `scene.v2-target.json`. `scene.v1-export.json` is untracked until it is added.

`curl -s -o /dev/null -w "%{http_code} %{url_effective}"` returned `404 http://localhost:5173/favicon.ico` and `404 http://localhost:5174/favicon.ico`.

## Incomplete / TODO

Owner checklist (not claimed here):

- Selected object gizmo stays attached after rename and after `setObjectVisible`.
- Orbit, then `setBackground`, `setObjectVisible`, or `setLightIntensity`, and the editor camera does not jump.
- DevTools shows the 404 at `http://localhost:5173/favicon.ico`.

Do not start M2.7 until this cleanup is reviewed.

## Related docs (decisions, earlier implementations)

- `0015-m2-1-schema-v2.md` (strict v1 schema)
- `0019-m2-2-product-showcase.md`
- `0020-m2-6-id-patching.md`

## Supersedes (if any)

The loose v1 migration recorded in `0020-m2-6-id-patching.md` and the "original v1 car export" role of `scene.v1-export.json` in `0019-m2-2-product-showcase.md`.
