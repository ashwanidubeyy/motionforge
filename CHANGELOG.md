# Changelog

## Unreleased

- **Milestone 6 (object creation)** — Cone/capsule primitives, hierarchy duplicate/ungroup commands, World/Local transform gizmo (`implementations/0041-milestone-6-object-creation.md`).
- **Milestone 6 (snap and lock)** — Grid snap on translate, document `locked` + hierarchy control, group selects new parent (`implementations/0042-milestone-6-snap-and-lock.md`).
- **Milestone 6 (align and distribute)** — World-space origin align/distribute via hierarchy **Align** menu (`implementations/0043-milestone-6-align-distribute.md`).
- **Milestone 6 (snap objects and pivot)** — Snap to other origins, `pivotOffset` command, inspector pivot actions, move gizmo proxy (`implementations/0044-milestone-6-snap-objects-pivot.md`).
- **Milestone 6 (viewport multi-select and mesh edit)** — Cmd/Ctrl+click in viewport; Tab mesh edit with vertex pick overlay (`implementations/0045-viewport-multiselect-mesh-edit.md`).
- **Milestone 6 (vertex move and collections)** — Buffer mesh geometry, bake on mesh edit enter, arrow nudge vertices; collections commands + hierarchy/inspector UI (`implementations/0046-mesh-vertex-move-collections.md`).
- **Milestone 6 (mesh edit preview)** — Double-sided viewport material while mesh edit is active (`implementations/0047-mesh-edit-double-sided-preview.md`).
- **Milestone 6 (mesh edit edge/face)** — Vertex / Edge / Face submodes with viewport picking and overlays (`implementations/0049-mesh-edit-edge-face-selection.md`).
- **Milestone 6 (mesh edit extrude/delete)** — Face extrude and delete by vertex, edge, or face selection (`implementations/0050-mesh-edit-extrude-delete.md`).
- **Milestone 6 (vertex drag gizmo)** — Translate gizmo for selected vertices in mesh edit (`implementations/0051-mesh-edit-vertex-drag-gizmo.md`).
- **Milestone 7 (texture upload)** — Studio PBR map upload/clear, manifest commands, export staging, sessionStorage reload, hydration fixes (`implementations/0052-m7-texture-upload-studio.md`).
- **Milestone 7 (presentation)** — Material opacity, scene HDRI environment, shadow toggle, ACES tone mapping + exposure (`implementations/0053-m7-opacity-hdri-shadows-tone.md`).

### Planning and docs

- **Release MVP v1.0** — Scope in `docs/ai/decisions/0018-release-mvp-v1-scope.md`; milestone gates, M6/M7 subsets, and **(MVP)** tags in `README.md` (`implementations/0048-release-mvp-readme-checklist.md`).
- **Product roadmap (M6–M14)** — Feature lists in `docs/ai/decisions/0017-product-roadmap-milestones-6-14.md`; `MASTER_PROMPT.md` §14 updated; per-item `[x]` / `[~]` / `[ ]` checklist in `README.md` (`implementations/0040-roadmap-milestones-6-14-docs.md`).
- **PROJECT_STATE** — MVP gates and next M6/M7 work tracked in `README.md`.

### GLB / GLTF asset pipeline

- **Schema v4** — `type: "model"` objects (`assetId`, material overrides), manifest `kind`, optional `*MapAssetId` on standard materials; cross-ref validation (`implementations/0039-gltf-model-assets.md`).
- **Runtime** — Placeholder groups, async `hydrateSceneAssets` (GLTF + textures), disposal, `createMotionForgeApp` and Studio `SceneBridge` hydration path; playback restart helpers and tests.
- **Exporter** — Bundle `.glb`/`.gltf`, rewrite sidecar URIs, collect map assets from materials.
- **Editor** — Commands extended for model-related document edits where needed.
- Example **`examples/duck-model/scene.v4.json`** + Khronos **`examples/Duck.glb`** for load, hydration, and export tests.
- **Studio dev** — Vite middleware serves `examples/` for local model URIs (`vite-examples-static.ts`).

### Studio editor UX

- **Toolbar** — `AddObjectMenu`, `SceneFileMenu`, and `ToolbarDropdown`; viewport/top-bar layout updates.
- **Guidance** — Optional UI instructions toggle (`ui-instructions-store`), `HintedButton`, inspector field hints and `InspectorHelpTip`.
- **Layout** — Resizable side panels (`use-panel-layout`, `PanelResizeHandle`).
- **Timeline** — Track scrub helper; sync transform keyframes at playhead during edits.
- **Inspector / actions** — Scene metadata edits, per-mesh unique material action, inspector and playback integration fixes.

### Examples

- `examples/kestrel-pod/scene.v4.json`: Kestrel S1 product scene (scroll showcase, click pulse, halo burst). Same document at `examples/product-showcase/product_showcase.json` (`0038-kestrel-pod-scene-v4.md`).

### Milestone 5

- **M5.1–M5.5** `createMotionForgeApp`, harness parity, `@motionforge/react` `MotionCanvas`, `@motionforge/exporter` (assets, Rapier wasm, standalone web), Studio **Export bundle** + dev zip middleware, `examples/react-minimal` (`implementations/0036-milestone-5-runtime-react-export.md`).
- **M5.5 fix** Studio dev `POST /motionforge/export` Vite middleware + path alignment; restart dev with `pnpm --filter @motionforge/studio dev` (`0037-studio-export-vite-route.md`).
- **M5.0** Plan in `decisions/0016-milestone-5-plan.md`.

### Milestone 4

- **M4.1–M4.7** Schema v4, interaction registry/runtime, scroll map, Rapier physics, particle burst, bloom, Studio interactions panel and preview mode (`implementations/0035-milestone-4-interactions.md`). Example `examples/interactive-hero/scene.v4.json`.
- **M4.0** Planning in `decisions/0015-milestone-4-plan.md`.

### Milestone 3

- **M3.0** Owner manual acceptance 2026-12-08 (`implementations/0034-milestone-3-acceptance.md`).
- **M3.1–M3.8** Schema v3 animations, `@motionforge/animation`, editor commands, runtime pose apply, Studio timeline/playback, `cube-bounce.v3.json`, harness transport (`0033`). Timeline UX: playhead, scrub preview, clip labels, preview/sync fixes (`0034`).

### Milestone 2

- **M2.17** Playwright Chromium smoke for Studio (`pnpm test:e2e`, `tests/e2e/`); gizmo drag manual per `decisions/0013-m2-17-gizmo-e2e-manual.md` (`0032-m2-17-playwright-smoke.md`).
- **M2.16** Removed `window.__motionforgeDev` and dev-only hook registration; kept `checkDocumentHandleSync` for Vitest (`0031-m2-16-remove-dev-hook.md`). KI-008 closed. Owner verified 2026-12-08.
- **M2.15** Studio acceptance tests for `examples/product-showcase/car.json` (Open JSON, build, id-patch edits, hierarchy/inspector, undo) (`0030-m2-15-car-showcase-acceptance.md`). Owner verified 2026-12-08.
- **M2.14** Toolbar create actions for cylinder, torus, point light, and spot light via editor commands and Studio executor (`0029-m2-14-toolbar-primitives-lights.md`). Owner verified 2026-12-08.
- **M2.13** `localStorage` autosave after committed commands and document replace; startup restore via `deserializeScene`; corrupt quarantine + dismissible banner; quota errors preserve prior save (`0028-m2-13-localstorage-autosave.md`). Owner verified 2026-12-08.
- **M2.12** Inspector materials (shared fields + assignment), lights, cameras, and scene background via editor commands (`0027-m2-12-inspector-materials-lights-cameras.md`). Owner verified 2026-12-08.
- **M2.11** Inspector transform (degrees in UI) and mesh geometry (`0026-m2-11-inspector-transform-geometry.md`). Owner verified 2026-12-08.
- **M2.10** Selection is `{ kind: "object" | "light" | "camera", id }`. Hierarchy lists lights and cameras. Editor-only light helper icons sit outside the document scene (`0025-m2-10-selection-lights-cameras.md`). Owner verified 2026-12-08.
- **M2.9** Hierarchy rename, delete subtree, group, reparent, and visibility through editor commands (`0024-m2-9-hierarchy-commands.md`). Owner verified 2026-12-08.
- **M2.8** Studio executor (owner verified 2026-12-08) (`0023-m2-8-studio-executor.md`).
- **M2.7** `@motionforge/editor` (owner verified 2026-12-08): command objects with before/after payloads, undo/redo, and coalesced transactions (`0022-m2-7-editor-commands.md`). No React or Three.js. Awaiting review.
- **M2.6 cleanup** Strict v1→v2 migration only. Owner verified 2026-12-08. `scene.v1-export.json` is a real Milestone 1 Studio export (box and sphere, no materials). The old car draft is `invalid-v1-car-draft.json` and deserialize rejects it at `lights.light-blue.type`. SceneBridge exhaustive-deps warning cleared. KI-015, KI-016 (`0021-m2-6-strict-v1-migration.md`).
- **M2.6** Id-level viewport patches for name, visibility, geometry, materials, lights, document camera, and background (`0020-m2-6-id-patching.md`, `0012-patch-versus-rebuild.md`). Full rebuild only for document replace, WebGL context restore, or a document that shares no object ids. KI-012 closed. Owner manual verification passed 2026-12-08.
- **M2.2** Product showcase v1/v2 fixtures, palette materials in `car.json`, core/runtime acceptance tests (`0019-m2-2-product-showcase.md`). Harness follow-up: neon torus `tubularSegments: 64` (ring) / `radialSegments: 12` (tube); lowered-metalness palette; KI-014; torus segment regression test. Owner verified the harness render 2026-12-08.
- **M2.4** Runtime `materialId` registry, sharing, ref-count, patch APIs (`0018-m2-4-runtime-materials.md`).
- **M2.5** Runtime point/spot lights (`0017-m2-5-runtime-lights.md`); full migrated car builds in viewport.
- **M2.3** Runtime cylinder, torus, document groups (`0016-m2-3-runtime-geometry-groups.md`).
- **M2.1** Schema v2, v1→v2 migration, cross-ref validation (`0015-m2-1-schema-v2.md`): materials, extended geometry/light types in schema; default migration on `deserializeScene`; loose migration for v1 showcase exports.
- Milestone 2 plan **accepted** (owner 2026-12-07): `docs/ai/decisions/0011-milestone-2-plan.md`. Docs-only session `sessions/2026-12-07-s19.md`. No schema, package, or dependency install in that session.
- **M2.0** SceneBridge baseline and studio typecheck (`0014-m2-0-typecheck-and-bridge.md`): KI-013, lifecycle/checkSync tests, incremental mesh sync; owner manual verification 2026-12-07.

### Milestone 1

- **Milestone 1 complete** — owner end-to-end verification 2026-12-07 (`0013-milestone-1-verification.md`).

### Added

- Monorepo scaffold (pnpm workspaces, Turborepo, TypeScript strict base, ESLint, Prettier) — M1.1–M1.3 (`implementations/0001-monorepo-tooling.md`).
- Scene document schema v1 in `@motionforge/schema` with validation, fixtures, and tests — M1.4–M1.5 (`implementations/0002-scene-schema-v1.md`).
- Core serialization, migration manager, factory, and round-trip tests in `@motionforge/core` — M1.6–M1.7 (`implementations/0003-core-serialization.md`).
- Runtime `buildScene`, `BuildSceneResult`, `SceneHandle`, and nine Vitest tests (fixture, transforms, subtree removal, dispose, core round-trip) in `@motionforge/runtime` — M1.8 (`implementations/0004-runtime-scene-builder.md`).
- Standalone Vite runtime harness (`harness:dev` / `harness:build`) with scene info panel, WebGL context restore, and cleanup — M1.9 complete (`implementations/0005-runtime-harness.md`; manual verification 2026-12-07).
- Studio dark editor shell (grid layout, placeholder panels, Tailwind 4 tokens, Vitest smoke test) — M1.10 complete (`implementations/0006-studio-shell.md`).
- Studio R3F viewport with editor camera, Drei grid/axes, WebGL2 gate, demand frameloop — M1.11–M1.12 complete (`implementations/0007-studio-viewport.md`).
- Document ↔ viewport bridge: SceneStore, diff/apply sync, SceneBridge, core edit helpers, DEV `checkSync` — M1.13 complete (`implementations/0008-document-viewport-bridge.md`).
- Runtime tests for `replaceObject`, `reparentObject`, `setBackgroundColor` — 16 runtime Vitest tests total.
- Create primitives toolbar, hierarchy panel, single `addPrimitiveFromToolbar` write path — M1.14 complete (`implementations/0009-create-primitives-hierarchy.md`).
- Object selection: SelectionStore, viewport picking, BoxHelper outline, hierarchy tree selection — M1.15 complete (`implementations/0010-object-selection.md`).
- Transform gizmo (translate/rotate/scale), one `commitTransform` write per drag, validation revert banner — M1.16A (`implementations/0011-transform-controls.md`).
- Fix scale-through-zero spam: clamp drag scale, defensive BoxHelper update, outline rebuild on revert (M1.16A).
- M1.16A transform gizmo — manual verification complete (2026-12-07).
- Save/load/reset: Download JSON, Open JSON, New scene, dirty indicator, beforeunload guard, `applyDocumentReplace` path (M1.16B).
- Fix Studio crash on Open JSON: SceneBridge resync on mount / `editorCameraEpoch`, wholesale scene diff rebuild; TransformControls uses `getHelper()` for Three 0.187.
- Fix primitives missing in viewport: remove stale `replaceBridgeFromDocument` on SceneBridge mount that could overwrite incremental adds.
- SceneBridge sync hardening: `SceneHandleLifecycleOwner`, `planDocumentSync`, stale-sync rebuild guard; incremental add/remove restored (decision 0007); `checkSync` empty-handle detection (`0014-scene-bridge-lifecycle.md`).
- Fix studio typecheck: gizmo drag-end passes `object3D` for transform revert path (KI-013).
- Transform gizmo: `getHelper()` + `useFrame` camera sync; commit on `dragging-changed` for scale/rotate.

### Changed

- `@motionforge/core` is a devDependency of `@motionforge/runtime` (tests only).

- `@react-three/fiber` and `@react-three/drei` are runtime `dependencies` in `@motionforge/studio`.