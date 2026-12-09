# Known issues

Last updated: 2026-12-09 (M7 texture upload)

## Open

### KI-019 — Studio-uploaded textures and long-term persistence

- **Same tab refresh:** bytes restored from `sessionStorage` when manifest URIs match (`0052`, `restoreUploadedTexturesForDocument`).
- **`localStorage` autosave** still stores scene JSON + manifest paths only, not image bytes in the autosave envelope.
- **New tab, other machine, JSON-only handoff:** re-upload textures or ship **Export bundle**; scene JSON references `./assets/{id}-{file}` paths by design (no base64 in scene JSON).

### KI-018 — Mesh edit buffer limitations

- Entering mesh edit bakes primitives to non-indexed `buffer` geometry. Legacy saves with the pre-2026-12-09 indexed-only bake (24-vertex boxes, 4-vertex planes) are auto-healed on next mesh-edit enter; other shapes may need undo or recreate.
- Vertex moves weld positions within `1e-5` units (coincident corners move together). Arrow nudges are mesh-local and require toolbar **Move** mode.
- Mesh edit uses a **viewport-only** double-sided material clone; exported scenes remain single-sided.
- Face **extrude** is single-step fixed distance (`0.25`); no distance slider. **Delete** cannot remove the last triangle (empty mesh rejected). Vertex **move** via gizmo or arrows only; no edge/face transform (`0051`).

### KI-017 — M3 timeline polish (not blocking M4)

- Keyframe time drag UI not wired (delete-on-click only). Per-keyframe easing UI minimal. Shared playhead across clips (no per-clip time). Tracked in `implementations/0034-milestone-3-acceptance.md`.

### KI-004 — No full automated browser rendering / gizmo test

- **M2.17:** Playwright smoke (`pnpm test:e2e`, `tests/e2e/`) covers toolbar add, hierarchy select, undo, Download/Open JSON, autosave reload. Translate-gizmo drag stays **manual** (`decisions/0013-m2-17-gizmo-e2e-manual.md`). Runtime harness visual checks still manual.

### KI-010 — Scale-through-zero outline NaN (mitigated 2026-12-07)

- **Fixed in code (M1.16A):** drag-scale clamp + defensive `BoxHelper.update` + outline rebuild on revert. Re-verify in browser after scale-through-zero on all axes.

### KI-009 — Autosave vs dirty baseline

- **Undo/redo** (M2.8–M2.12): toolbar add, gizmo transform, hierarchy edits, and Inspector (transform, geometry, materials, lights, cameras, background). Cmd/Ctrl+Z, Shift+Cmd/Ctrl+Z, Ctrl+Y. Open JSON and New scene clear history. Slider/color drags in Inspector coalesce to one undo entry. The translate gizmo stays on document objects.
- **Autosave (M2.13):** `localStorage` after committed commands, undo/redo, and document replace. Reload restores via `deserializeScene`. Corrupt saves quarantined with banner; quota errors keep the previous save. **Unsaved dot** still tracks last explicit Download/Open/New baseline, not autosave; `beforeunload` when dirty relative to that baseline. Multi-tab: last write wins.

### KI-007 — THREE_CJS_DEPRECATED in Vitest (Node)

- Studio tests that import R3F/drei trigger Node `THREE_CJS_DEPRECATED` from a transitive CJS `require("three")`. Browser build uses ESM; not a known runtime defect.

### KI-005 — eslint-plugin-react vs ESLint 10

- **`eslint-plugin-react@7.37.5`** peer requires `eslint` `^9.7` max. Studio uses **`eslint-plugin-react-hooks@7.1.1`** only until a React plugin supports ESLint 10.

### KI-015 — `THREE.Clock` deprecation warning

- `three@0.187.0` marks `Clock` `@deprecated since r183` (`node_modules/three/src/core/Clock.js`). `@react-three/fiber@9.8.2` still constructs it (`new THREE.Clock()` in its events bundle). MotionForge code does not construct `Clock`. The console warning comes from that dependency. A future 3D-stack upgrade (`three` / `@react-three/fiber`) that uses `THREE.Timer` removes it. Do not patch `node_modules`.

### KI-016 — 404 for `/favicon.ico` on page load

- Studio `apps/studio/index.html` has no favicon link, and there is no `public/favicon.ico`. The browser requests the default icon. `curl` against the running Studio dev server returned **404** for `http://localhost:5173/favicon.ico` (Vite `server.port` 5173). The runtime harness on port 5174 returns the same 404 for `http://localhost:5174/favicon.ico`. Owner should confirm this is the URL shown in DevTools.

### KI-014 — Metallic materials look dark without an environment map

- `MeshStandardMaterial` with moderate/high **metalness** needs an environment map (or strong fill) to read clearly; the runtime harness and Studio build scenes with lights only. Showcase palette was lowered for M2.2 owner check (`0019-m2-2-product-showcase.md`). **Scene environment / IBL settings** are a later milestone; not a runtime build bug.

## Resolved

### KI-008 — DEV console hook (`window.__motionforgeDev`) (resolved 2026-12-08, M2.16)

- Removed `motionforge-dev-hook.ts` and dev bootstrap in `main.tsx`. Sync checks remain in `apps/studio/src/dev/check-sync.ts` for tests (`0031-m2-16-remove-dev-hook.md`).

### KI-012 — Settings/camera/light edits still full-rebuild the viewport (resolved 2026-12-08, M2.6)

- Non-replace edits patch the existing `SceneHandle` by id (`0012-patch-versus-rebuild.md`, `0020-m2-6-id-patching.md`). Proven by `apps/studio/src/viewport/scene-sync/id-patch.test.ts`: "patches each non-replace edit without calling buildScene again" and "matches a fresh build after a seeded sequence of valid edits". A thrown patch still rebuilds from the current document. Owner visual checklist passed 2026-12-08.

### KI-001 — Node vs vitest / nanoid `engines` (resolved 2026-12-07)

Active Node **v26.14.0** satisfies **vitest@5.1.2** and **nanoid@6.0.2** `engines`. Previously failed on v20.20.0.

### KI-003 — `@types/node` vs vitest peer (resolved 2026-12-07)

Pinned **`@types/node@26.6.11`** (Node 26 major) satisfies vite and vitest optional `@types/node` peers at pinned versions.

### KI-006 — Temporary Studio viewport lights (resolved 2026-12-07)

- Removed with M1.13; document lights come from `buildScene` / `SceneHandle`.

### KI-002 — Incomplete memory bootstrap (resolved 2026-12-07)

- Full `docs/ai/MASTER_PROMPT.md` in git (858 lines). Use §§4–7 for architecture memory; §12 for coding standards.

### KI-013 — Studio typecheck: gizmo commit omits `object3D` (resolved 2026-12-07, M2.0)

- `EditorTransformControls.tsx` passes `object3D: attached`; revert path tested in `transform-commit-guard.test.ts`. Verified `pnpm --filter @motionforge/studio typecheck` in `0014-m2-0-typecheck-and-bridge.md`.

### KI-011 — Product-showcase fixture names (resolved 2026-12-07, M2.2)

- `examples/product-showcase/scene.v1-export.json`, `scene.v2-target.json`, and v2 `car.json` in repo; see `0019-m2-2-product-showcase.md`.