# 0020 – M2.6 id patching

Date: 2026-12-08
Milestone / task: M2.6
Status: partial (code and automated tests done; owner manual checklist not run)

## Objective

Non-transform edits patch the existing runtime handle by object, light, or camera id. A full rebuild remains only for a genuine document replace (Open JSON, New scene, canvas remount after WebGL context restore, or a document that shares no object ids with the previous one).

## Before coding

- `node -v` → `v26.14.0`. `pnpm install --frozen-lockfile` → lockfile up to date, Done in 672ms.
- Baseline `pnpm turbo run typecheck lint test` (before M2.6 edits): 12/12 successful. Schema 20, core 30, runtime 34, studio 93. Studio lint: 1 warning, `SceneBridge.tsx` `react-hooks/exhaustive-deps` on `bridge.handle`.
- `examples/product-showcase/car.json` neon torus: `radialSegments` 12, `tubularSegments` 64. Palette: platform `#2a3350`, body and cabin `#3a4a7a`, wheels `#15151c`, neon `#176bff` (emissive `#176bff`, intensity 2.5).
- Swap-sensitive test: `maps torus radialSegments and tubularSegments to TorusGeometry without swapping` in `packages/runtime/src/__tests__/geometry-and-groups.test.ts`. Temporarily passing `tubularSegments` then `radialSegments` into `TorusGeometry` failed that test: `expected 32 to be 5` at `parameters.radialSegments` (fixture radial 5, tubular 32). `git checkout -- packages/runtime/src/geometry-factory.ts` restored `geometry.radialSegments` then `geometry.tubularSegments`.
- Loose v1 path is still required. `car.json` is schemaVersion 2, so `migrateDocumentV1ToV2` is not used for it. `examples/product-showcase/scene.v1-export.json` is schemaVersion 1 and fails strict v1 (cylinder, torus, point lights). With the loose call removed, core-roundtrip "migrates the product showcase v1 export (cylinder, torus, point lights)" and product-showcase-fixtures "migrates scene.v1-export.json without dropping scene content" returned `ok: false`. "opens car.json" still passed. The loose call was restored.
- What the loose path tolerates, and why it is safe: only `schemaVersion === 1` documents that fail `validateSceneDocumentV1`. It fills missing cylinder `heightSegments`, point/spot `distance`/`decay`, spot `angle`/`penumbra`, directional position `(5, 10, 7)` and target origin, optional `materialId` (`material-default`), and a missing materials map. Groups, torus, and point/spot lights that the historical export used are passed through. The result must pass `validateSceneDocument` (strict v2) or the step returns null and deserialize fails. Unknown object entries and unknown light types now fail the whole loose migration (return null) instead of being dropped. Rejection tests in `packages/core/src/__tests__/migrate-v1-rejection.test.ts` load the real v1 export and mutate it: cylinder height -1, torus tube 0, point color `"blue"`, geometry type `"cone"`, light type `"area"`. All five expect `deserializeScene` `ok: false`.

## What was implemented

- Runtime patch methods on `SceneHandle`, idempotent and no-throw after `dispose`: `setObjectVisible`, `renameObject`, `replaceGeometry` (old geometry disposed once; same material instance kept), `addLight`, `removeLight`, `updateLight` (in-place fields, or remove+add when the Three.js class does not match; light and target `matrixWorld` updated so the world target matches the document), `updateCamera`, `setActiveCamera`, `getDocumentCamera`. Existing `setObjectMaterial`, `updateMaterial`, `reparentObject`, `addObject`, `removeObject`, `setBackgroundColor` stay. `addObject` accepts a group.
- `diffScenes` emits those operations. Order: object removals (children first), light removals, material updates, object additions (parents first), light additions, then reparent, rename, visibility, geometry, material assignment, transform, same-type light updates, camera update or active-camera switch, background. Transform-only edits stay `applyTransform`. Wholesale object-id replacement (both sides non-empty, no shared ids) is the only diff-level rebuild. Metadata, asset manifest, `rootIds` order alone, and inactive-camera-only field edits emit no runtime operation.
- `applyOperations` catches a thrown patch, logs `Scene patch failed; rebuilding viewport.` plus the reason, calls `onPatchFailure`, disposes the handle, and rebuilds from the current document. A planned rebuild does the same dispose+rebuild without the error message.
- `planDocumentSync` advances the synced document only when the handle matches the next document and does not match the synced document. Same-id edits fall through to the diff.
- `SceneBridge` does not `setState` when the handle reference is unchanged. It calls `invalidate()`, `setActiveSceneHandle`, `syncSceneAttachments`, and `rebuildSelectionOutline`. A new handle (planned rebuild or failure fallback) updates React state. The viewport message is `UI.viewport.patchFailed`.
- Editor orbit camera config is memoized on `editorCameraEpoch` only (`resolveEditorCameraConfig`). `EditorCamera` is `memo`. Background color is a separate live prop. Document camera edits do not change the epoch, so they do not reset the orbit camera. Open / New / context restore still remount the canvas.
- Visibility and rename keep the same `Object3D` (gizmo stays). Geometry replacement creates a new mesh with the same id; attachment sync re-attaches the gizmo and outline.
- Core mutators: `setObjectVisible`, `renameObject`, `setMaterialColor`, `setLightIntensity`, `moveLight` (ambient returns a typed error), `setCameraFov`, `setActiveCamera`. Valid results pass schema validation. A deep-frozen input is not mutated. An unknown id returns a typed error.
- DEV hook (`window.__motionforgeDev`, loaded only from `import.meta.env.DEV`) adds `setObjectVisible`, `renameObject`, `setMaterialColor`, `setLightIntensity`, `moveLight`, `setCameraFov`, `setActiveCamera`. `setBackground` was already present. Removed in M2.16.

## Files created or modified

- `packages/runtime/src/scene-handle.ts` – id patch methods
- `packages/runtime/src/camera-manager.ts` – document camera field and active-camera updates
- `packages/runtime/src/lighting-manager.ts` – insert, in-place update, world target
- `packages/runtime/src/object-factory.ts` – `createGeometry`
- `packages/runtime/src/index.ts` – `DocumentCameraState`
- `packages/runtime/src/__tests__/scene-handle-id-patch.test.ts` – real handle, no WebGL mock
- `packages/core/src/scene-document-edits.ts` – immutable mutators
- `packages/core/src/index.ts` – exports
- `packages/core/src/__tests__/scene-document-edits.test.ts` – frozen input, validation, unknown id
- `packages/core/src/migrations/migrate-v1-to-v2.ts` – loose path fails closed on unknown types
- `packages/core/src/__tests__/migrate-v1-rejection.test.ts` – bad v1 files rejected
- `apps/studio/src/viewport/scene-sync/diff-scenes.ts` – patch operations and order
- `apps/studio/src/viewport/scene-sync/apply-operations.ts` – apply plus failure rebuild
- `apps/studio/src/viewport/scene-sync/id-patch.test.ts` – equality, no second `buildScene`, dispose, order, fallback, seeded sequence
- `apps/studio/src/viewport/scene-sync/diff-scenes.test.ts` – background is `setBackground`
- `apps/studio/src/viewport/scene-sync/apply-operations.test.ts` – background does not rebuild
- `apps/studio/src/viewport/scene-bridge-document-sync.ts` – advance-synced only when the handle was built ahead of the synced ref
- `apps/studio/src/viewport/scene-bridge-document-sync.test.ts` – visibility patch when ids already match
- `apps/studio/src/viewport/scene-handle-lifecycle.test.ts` – duplicate add rebuilds instead of throwing
- `apps/studio/src/viewport/SceneBridge.tsx` – imperative patch, no setState on the same handle
- `apps/studio/src/viewport/scene-attachment-sync.ts` – gizmo reattach after patch
- `apps/studio/src/viewport/EditorTransformControls.tsx` – registers attachment sync
- `apps/studio/src/viewport/editor-camera-config.ts` – epoch snapshot
- `apps/studio/src/viewport/editor-camera-config.test.ts` – same epoch keeps the snapshot
- `apps/studio/src/viewport/EditorCamera.tsx` – `memo`
- `apps/studio/src/viewport/Viewport.tsx` – epoch-keyed camera, live background
- `apps/studio/src/viewport/ViewportCanvas.tsx` – separate `backgroundColor` prop
- `apps/studio/src/constants/ui.ts` – `viewport.patchFailed`
- `apps/studio/src/dev/motionforge-dev-hook.ts` – DEV mutators
- `docs/ai/decisions/0012-patch-versus-rebuild.md` – per-kind path table
- `docs/ai/decisions/0007-document-viewport-sync.md` – status line points at 0012

## How it works (key design, data flow)

The store subscription stays imperative. `diffScenes` produces operations. `applyOperations` mutates the current handle. `publishHandle` updates the gizmo/outline registries and `invalidate()` requests one frame (`frameloop` is `demand`). React state changes only when the `Scene` object is replaced. The editor orbit camera reads a config frozen at `editorCameraEpoch`. `SceneHandle.camera` is the document camera.

Per-kind paths are in `decisions/0012-patch-versus-rebuild.md`.

## Public APIs / types added

- Runtime: `setObjectVisible`, `renameObject`, `replaceGeometry`, `addLight`, `removeLight`, `updateLight`, `updateCamera`, `setActiveCamera`, `getDocumentCamera`, `getLight`, `DocumentCameraState`.
- Core: `setObjectVisible`, `renameObject`, `setMaterialColor`, `setLightIntensity`, `moveLight`, `setCameraFov`, `setActiveCamera`.
- DEV only: the matching `window.__motionforgeDev` methods.

## Dependencies added (exact versions)

None.

## Verification (real results)

After the lifecycle test was updated to expect a rebuild (the first full run failed that one test: `expected [Function] to throw` / received `undefined`, because a failed patch no longer throws):

- `node -v` → `v26.14.0`
- `pnpm install --frozen-lockfile` → `Done in 672ms`, lockfile up to date
- `pnpm turbo run typecheck lint test` → **12 successful, 12 total**
  - `@motionforge/schema`: typecheck pass, lint pass, **20** tests
  - `@motionforge/core`: typecheck pass, lint pass, **38** tests (edits 10, fixtures 5, migrate-v1-rejection 5, roundtrip 18)
  - `@motionforge/runtime`: typecheck pass, lint pass, **40** tests
  - `@motionforge/studio`: typecheck pass, lint **0 errors, 1 warning** (`SceneBridge.tsx:204` `react-hooks/exhaustive-deps` on `bridge.handle`, pre-existing), **103** tests
- `pnpm --filter @motionforge/studio build` → `tsc --noEmit` then vite, `✓ built in 1.15s`
- `grep -r __motionforgeDev apps/studio/dist` → no matches (exit 1)

Manual check: not run. The agent cannot see the screen. Owner checklist is under Incomplete.

## Incomplete / TODO

Owner, in Studio, open `examples/product-showcase/car.json`. In the console:

1. `setMaterialColor` on the neon material, `moveLight` on a point light, `setLightIntensity`, `setCameraFov`, `setBackground`, `renameObject`, and `setObjectVisible` on a wheel. Each change must appear immediately without moving the mouse.
2. Orbit first, then edit. The editor camera must not jump.
3. Select the car body, toggle its visibility and rename it. The gizmo must stay attached.
4. `checkSync` must be ok after each call. Idle CPU stays low. The console stays clean.

Do not start M2.7 until that checklist is confirmed.

## Related docs (decisions, earlier implementations)

- `decisions/0012-patch-versus-rebuild.md`
- `decisions/0007-document-viewport-sync.md` (transform/add/remove/reparent still apply)
- `decisions/0011-milestone-2-plan.md` M2.6 section
- `implementations/0014-m2-0-typecheck-and-bridge.md` through `0019-m2-2-product-showcase.md`

## Supersedes (if any)

The settings, camera, light, material, and background full-rebuild rows of decision 0007. KI-012.
