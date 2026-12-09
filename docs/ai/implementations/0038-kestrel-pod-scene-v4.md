# 0038 – Kestrel S1 schema v4 product scene

Date: 2026-12-09
Milestone / task: Example scene (schema v4)
Status: complete

## Objective

A loadable schema v4 product scene for the Kestrel S1 Acoustic Monitor that `validateSceneDocument` accepts.

## What was implemented

- `examples/kestrel-pod/scene.v4.json` and the same document at `examples/product-showcase/product_showcase.json`.
- Schema test that parses the kestrel file with `validateSceneDocument` and `deserializeScene`.

The draft used v2-style names and interaction fields the v4 strict schemas reject. The saved document follows `sceneDocumentSchema` and `examples/interactive-hero/scene.v4.json`: `metadata.id` plus ISO timestamps, `settings.backgroundColor`, `parentId: null` on roots, cylinder `heightSegments`, sphere geometry limited to `radius`, directional `target`, spot `distance` / `decay` / `angle` / `penumbra`, click `targetObjectId`, and `setClipTime.timeExpression` (`linearMap`, `scrollSource: "page"`).

Click rules target the chassis, cone, halo, and cap meshes. Studio and React resolve the hit mesh id, so a rule on the `pod-assembly` group would not run when a child mesh is clicked. Scroll maps page progress 0–1 onto `Scroll Showcase` time 0–4. Click plays `Live Pulse Demo` and triggers `fx-halo-spark`.

## Files created or modified

- `examples/kestrel-pod/scene.v4.json` – v4 product scene
- `examples/product-showcase/product_showcase.json` – same document
- `packages/schema/src/__tests__/scene-schema-v4.test.ts` – fixture validation
- `README.md` – examples table row

## How it works (key design, data flow)

`pod-assembly` is a group. Chassis, woven cone, torus LED halo (`mat-halo` emissive `#38bdf8`, intensity 1.65), and scaled sphere cap are children. `pedestal-stage` is a root cylinder. Background `#0a0d14` with ambient, directional key, and spot rim. Bloom is enabled. `Scroll Showcase` rotates the group and lifts the cap (peak offset `{ x: 0.18, y: 1.75, z: 0.12 }`). `Live Pulse Demo` scales the halo.

## Public APIs / types added

None.

## Dependencies added (exact versions)

None.

## Verification (real results)

- typecheck: `pnpm --filter @motionforge/schema typecheck` exit 0
- lint: `pnpm --filter @motionforge/schema lint` exit 0
- tests: `pnpm --filter @motionforge/schema test` — 4 files, 27 tests passed. `vitest run src/__tests__/scene-schema-v4.test.ts -t kestrel` — 1 passed, 4 skipped.
- manual check: not loaded in Studio in this session

## Incomplete / TODO

- Studio Open JSON visual check (scroll scrub, click pulse, bloom, burst) is not done.

## Related docs (decisions, earlier implementations)

- `0035-milestone-4-interactions.md`
- `examples/interactive-hero/scene.v4.json`

## Supersedes (if any)
