# 0016 – Milestone 5 plan

Date: 2026-12-08
Status: **proposed** (planning only; no application code until Milestones 3–4 are accepted and complete, then this file is accepted)

Prerequisites: Milestone 3 verified (`0014`). Milestone 4 verified (`0015`). Assumes schema v4 (or latest), `@motionforge/runtime` runs animations + interactions + optional physics/effects, and Studio can author the full document.

## Context

README and `docs/ai/MASTER_PROMPT.md` §14 define Milestone 5 as: independent runtime, React package, asset bundling, React export, standalone web export.

**Accepted when:** an exported scene opens and runs with Studio not present (README §314).

Today:

- `@motionforge/runtime` builds and patches scenes; harness (`packages/runtime/harness`) is a dev Vite app, not a consumer-facing export.
- No `packages/react`, `packages/exporter`, or `packages/assets`.
- Studio **Download** is JSON only (`prepareSceneDownload` → `serializeScene`).
- `assetManifest` entries `{ id, uri }` are never resolved or copied.
- README shows target API `MotionCanvas` from `@motionforge/react` — **not implemented**.

Milestone 6 (backend, projects, publishing) is out of scope. M5 must produce artifacts a developer can host on static storage or embed in their app.

## Options considered (with trade-offs)

### 1. What “export” ships

| Artifact | Contents | Pros | Cons |
| --- | --- | --- | --- |
| **JSON only** | Current behavior | Done | No independence guarantee for assets/wasm |
| **Folder bundle** | `scene.json`, `assets/*`, `runtime` ESM chunk, `index.html` | Static hosting, no Studio | Build pipeline work |
| **npm package** | Scoped package per scene | CI friendly | Versioning, registry story |
| **React component zip** | App stub + deps list | Fast handoff | Duplicates folder bundle |

Recommendation: **M5 delivers (A) folder bundle “standalone web” and (B) React integration package** `@motionforge/react` that loads the same runtime entry. Optional **(C) exporter CLI** `pnpm --filter @motionforge/exporter export --scene … --out …` invoked from Studio Export button (real, not fake).

### 2. Runtime public API shape

**Export only `buildScene`** — consumers must wire loop, interactions, resize.

**`createMotionForgeApp(options)`** — returns `{ mount(el), unmount(), setScrollProgress(n) }` wrapping deserialize → build → interaction + animation clocks → render loop.

Recommendation: **`packages/runtime/src/motion-app.ts`** (name at implementation time) as the single orchestration used by harness, react, and standalone bundle. Harness refactors to call it (behavior parity test). Studio does not import it for edit mode.

### 3. `@motionforge/react`

Thin wrapper: `MotionCanvas` props `{ scene: SceneDocument | string | URL, responsive?: boolean, className?: string }`.

- Parses/deserializes once on scene change.
- R3F `Canvas` with `frameloop` demand or always based on whether clip/physics running (same rules as M3/M4).
- **No Studio stores.** No editor commands.
- Depends: `runtime`, `core`, `schema`, `@react-three/fiber`, `three` (exact pins aligned with studio).

Recommendation: create **`packages/react`** when M5.2 starts; eslint forbids imports from `studio` and `editor`.

### 4. Exporter package

**In Studio only** — exporter logic trapped in app.

**`@motionforge/exporter`** depending on `schema`, `core`, `runtime` (types/build metadata only), `fs` via Node.

Recommendation: **`packages/exporter`** Node-targeted (Vitest node). Reads document, walks `assetManifest` + texture refs when they exist, copies files into `dist/`, rewrites URIs to relative paths, emits `scene.json` + `manifest.json` (export metadata: schema version, motionforge version, hashed assets). Studio Export button calls exporter through a **dev server API route** or **client-side zip** (see question below).

### 5. Asset bundling depth for M5

Milestone 2–4 scenes are mostly procedural geometry; manifest often empty.

Recommendation: M5 **implements the pipeline** with:

- Copy by `uri` if `file:` or relative path on disk at export time.
- Reject http(s) URLs in v1 exporter unless `allowRemoteAssets` dev flag (default false).
- **Placeholder** for GLB: schema may still lack `mesh.gltf` type; if not added in M4, M5 only bundles manifest entries and documents the gap. Do not fake GLB.

### 6. Standalone web export layout

```
my-export/
  index.html
  scene.json
  assets/          # optional
  chunks/
    motionforge-runtime-[hash].js
    rapier-[hash].wasm   # if physics.enabled
  styles.css         # minimal fullscreen canvas
```

Vite library mode builds runtime entry; second Vite config in `apps/playground` or `packages/exporter/templates/standalone` as the HTML shell.

Recommendation: **template in exporter**; version stamp in `manifest.json`.

### 7. Versioning exported scenes

Exported `scene.json` should remain the source of truth; embed `metadata.exportedAt` only in sidecar `manifest.json`, not mutating document unless owner wants export stamp in metadata (default **no**).

## Decision

Proceed after M4 acceptance, one subtask at a time.

### In scope

- **`MotionForgeApp` orchestration** in runtime (deserialize, build, dispose, resize, context loss, animation + interaction + physics ticks).
- **`@motionforge/react`**: `MotionCanvas` + documented props; example in `examples/` consuming exported JSON.
- **`@motionforge/exporter`**: bundle writer, URI rewrite, wasm copy for Rapier when needed.
- **Studio Export UI**: real button produces zip or folder download (implementation choice in open questions).
- **Documentation**: public API in package README + `docs/ai/implementations` when built.
- **Tests**: export round-trip — deserialize bundled `scene.json`, buildScene ok; React smoke test render without throw (jsdom/WebGL limits apply); Node exporter test copies fixture asset.
- **CI**: turbo tasks for new packages; no requirement to add Playwright export e2e in M5 (owner manual checklist).

### Out of scope

- Backend upload, signed URLs, CDN (M6).
- Dashboard app.
- npm publish to public registry (can be `private: true` workspace packages only).
- Code splitting per object, LOD, asset compression pipelines.
- `react-router` marketing site.
- Embedding Studio in export.
- AI or template gallery (M7).

### Package boundaries

| Package | Milestone 5 responsibility |
| --- | --- |
| `runtime` | `createMotionForgeApp`, document orchestration, re-export stable types |
| `react` | R3F `MotionCanvas`, lifecycle, resize |
| `exporter` | Node bundle assembly, manifest, path rewrite |
| `studio` | Export dialog/button, progress/errors, optional invoke exporter via CLI in dev |
| `core` / `schema` | Unchanged unless export needs export-time validate helper |
| `animation` | Used by runtime app; no change unless API gaps |

Dependency direction (README §5.1):

```
RUNTIME + SCHEMA → EXPORTER
RUNTIME → REACT
STUDIO → EDITOR + RUNTIME + CORE (exporter optional devDep for Export button)
```

Exporter must not import Studio or React.

### Subtasks

#### M5.0 — This plan

Docs only.

#### M5.1 — `createMotionForgeApp` + harness refactor

- Extract loop from `harness/main.ts` into runtime.
- API: mount, unmount, loadDocument, getHandle (optional debug).
- Wires M3 animation clock + M4 interaction runtime when present in document.
- Tests: load M3 fixture, step time, position matches sampler; dispose clears GPU resources (existing dispose tests extended).

#### M5.2 — `@motionforge/react`

- Package scaffold, tsconfig, eslint (no studio/editor).
- `MotionCanvas` implementation.
- Example `examples/react-minimal/` Vite app importing workspace packages.
- Vitest: renders loading state; mocks WebGL if needed.

#### M5.3 — Exporter core

- Walk document for asset references (`assetManifest` + future material maps).
- Copy files, emit `scene.json` + `manifest.json`.
- Rapier wasm file copied when `physics.enabled`.
- Unit test: temp dir export from fixture with one dummy asset file.

#### M5.4 — Standalone template build

- Vite build producing `index.html` + chunks.
- Exporter invokes template build or embeds prebuilt shell with injectable scene path.
- `pnpm --filter @motionforge/exporter run export -- …` script.

#### M5.5 — Studio Export

- Top bar Export (distinct from Download JSON if both kept: Download = raw document; Export = bundle).
- User picks format: **React project stub** vs **standalone static** (or single default).
- Errors surface in banner; no silent failure.
- Does not commit `apps/studio/dist` export output to git.

#### M5.6 — Acceptance + docs

- Owner manual: unzip standalone, `npx serve`, scene runs clicks/scroll from M4 example; open React example with `pnpm dev` without Studio.
- Record package exports in README MotionForge Runtime section.
- Implementation doc `003x-milestone-5-verification.md` after owner sign-off.

### Risks

| Risk | Mitigation |
| --- | --- |
| Export bundle huge (Rapier wasm) | Conditional include; document in manifest |
| Browser `file://` CORS | Docs: use local server |
| React and harness drift | Both call `createMotionForgeApp` only |
| Zip download in browser | `client-zip` or File System Access; pin if added |
| Missing assets at export | Validate manifest paths; fail export with clear errors |
| Schema newer than runtime | Embed `schemaVersion` in manifest; runtime errors with migration message |

### Proposed dependencies (not installed until subtasks, owner approval)

| Package | Version | License | Used in |
| --- | --- | --- | --- |
| (none required for M5.1–M5.2 if M4 pins already added) | | | |
| Optional `client-zip` or `fflate` | TBD at M5.5 | TBD | studio or exporter for browser zip |

Re-search exact pin at install time per `docs/ai/DEPENDENCIES.md` policy.

## Consequences

- Harness becomes a thin dev shell; behavioral regressions caught by tests in M5.1.
- Third-party sites depend on `@motionforge/react` version aligned with exported `manifest.json` motionforgeVersion.
- Milestone 6 can upload exporter output blob without changing bundle layout.

## Open questions for the owner

1. **Export UX** — Browser zip download vs “save folder” CLI only for M5?
2. **Download vs Export** — Keep both buttons (JSON vs bundle) or replace Download?
3. **`apps/playground`** — Create minimal app in M5.2 for demos, or only `examples/`?
4. **GLB** — Defer mesh type to post-M5, or slip minimal `gltf` mesh + asset load into M5.3?
5. **Public package names** — Publish `@motionforge/react` on npm eventually, or workspace-only until M6?
6. **MotionCanvas API** — Accept README props (`scene`, `responsive`) only for v1, or require `onError` / `onReady` callbacks day one?