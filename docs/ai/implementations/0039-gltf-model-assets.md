# 0039 – GLB/GLTF model assets and material maps

Date: 2026-12-09
Milestone / task: Post-M5 asset pipeline
Status: complete

## Objective

Support external `.glb`/`.gltf` models and optional PBR texture maps via `assetManifest`, with loading in runtime, Studio viewport, `@motionforge/react`, and standalone export bundling.

## What was implemented

- Schema v4: `type: "model"` scene objects (`assetId`, optional `materialId` / `materialOverrides`), optional `kind` on manifest entries, optional `*MapAssetId` fields on `standard` materials.
- Cross-reference validation for model assets, material map assets, and manifest IDs.
- Runtime: synchronous placeholders for model objects, async `hydrateSceneAssets` (GLTFLoader + TextureLoader), disposal on scene teardown, integration in `createMotionForgeApp` and Studio `SceneBridge`.
- Exporter: copies `.glb`/`.gltf`; rewrites sidecar URIs for `.gltf` with external buffers/images.

## Files created or modified

- `packages/schema/src/scene-schema.ts` – `modelObjectSchema`
- `packages/schema/src/scene-schema-v2.ts` – material maps, manifest `kind`
- `packages/schema/src/asset-manifest.ts` – URI helpers
- `packages/schema/src/cross-ref.ts` – model and map validation
- `packages/runtime/src/scene-asset-hydrator.ts` – hydration controller
- `packages/runtime/src/gltf-model-loader.ts`, `model-material-apply.ts`, `dispose-object3d.ts`, `resolve-scene-asset-uri.ts`
- `packages/runtime/src/scene-handle.ts`, `scene-manager.ts`, `object-factory.ts`, `motion-app.ts`
- `packages/exporter/src/export-scene-bundle.ts`, `rewrite-gltf-uris.ts`, `bundle-gltf-assets.ts`, `collect-asset-uris.ts`
- `apps/studio/src/viewport/SceneBridge.tsx`, `scene-sync/diff-scenes.ts`
- Tests: `scene-schema-v4.test.ts`, `scene-asset-hydrator.test.ts`, `export-scene-bundle.test.ts`

## How it works (key design, data flow)

1. `buildScene` inserts empty `Group` placeholders for `model` objects (primitives unchanged).
2. After handle creation, `SceneAssetHydrationController.hydrate` loads textures onto `MeshStandardMaterial` instances and GLTF roots, then `mountLoadedModel` swaps placeholders while preserving hierarchy children and transform.
3. Cancelled hydration generations avoid applying loads after dispose or fast document switches.
4. Export walks `assetManifest`; `.gltf` JSON is rewritten so sidecars use `./{assetId}-gltf-{basename}` beside the exported gltf.

## Public APIs / types added

- `ModelObject`, `ModelMaterialOverride`, `AssetManifestKind`
- `resolveAssetManifestUri`, `isModelAssetUri`, `inferAssetKindFromUri`
- `hydrateSceneAssets`, `hydrateSceneAssetsForHandle`, `SceneAssetHydrationController`, `resolveSceneDocumentBaseUrl`

## Dependencies added (exact versions)

None (uses `three/addons/loaders/GLTFLoader.js`).

## Verification (real results)

- `pnpm --filter @motionforge/schema typecheck` – exit 0
- `pnpm --filter @motionforge/runtime typecheck` – exit 0
- `pnpm --filter @motionforge/studio typecheck` – exit 0
- `pnpm --filter @motionforge/schema lint` – exit 0
- `pnpm --filter @motionforge/runtime lint` – exit 0
- `pnpm --filter @motionforge/exporter lint` – exit 0
- `pnpm --filter @motionforge/schema test` – 28 passed
- `pnpm --filter @motionforge/runtime test` – 52 passed
- `pnpm --filter @motionforge/exporter test` – 5 passed
- `examples/duck-model/scene.v4.json` + `examples/Duck.glb`: schema 29 tests, runtime `duck-glb-fixture.test.ts` (54 runtime tests), exporter bundles real Duck GLB
- Manual browser load in Studio not run in this session

## Incomplete / TODO

- Studio Inspector UI for adding/editing `model` objects and texture map fields
- Physics colliders for loaded models
- Remote GLB URLs in export still rejected unless `allowRemoteAssets`

## Related docs (decisions, earlier implementations)

- `0035-milestone-4-interactions.md` – `assetManifest` existed without loading
- `0036-milestone-5-runtime-react-export.md` – export asset walk

## Supersedes (if any)

None