# Known issues

Last updated: 2026-12-07 (Milestone 2 accepted)

## Open

### KI-004 — No automated browser rendering test

- Runtime harness (M1.9) and Studio shell (M1.10) rely on manual browser checks. **Playwright** (or similar) smoke tests are a future item.

### KI-008 — DEV console hook (`window.__motionforgeDev`)

- Optional debug aid. `loadFixture` uses validate → serialize → `deserializeScene` → `applyDocumentReplace` (same path as **Open JSON**). APIs: `loadFixture`, `addPrimitive`, `removeObject`, `setBackground`, `select`, `checkSync`. DEV only; not in production bundles.

### KI-010 — Scale-through-zero outline NaN (mitigated 2026-12-07)

- **Fixed in code (M1.16A):** drag-scale clamp + defensive `BoxHelper.update` + outline rebuild on revert. Re-verify in browser after scale-through-zero on all axes.

### KI-009 — No undo/redo or autosave

- **Download JSON** / **Open JSON** (M1.16B) persist scenes manually. **No undo/redo** until M2 commands. **No autosave** until M2. Unsaved dot + `beforeunload` when dirty.

### KI-007 — THREE_CJS_DEPRECATED in Vitest (Node)

- Studio tests that import R3F/drei trigger Node `THREE_CJS_DEPRECATED` from a transitive CJS `require("three")`. Browser build uses ESM; not a known runtime defect.

### KI-005 — eslint-plugin-react vs ESLint 10

- **`eslint-plugin-react@7.37.5`** peer requires `eslint` `^9.7` max. Studio uses **`eslint-plugin-react-hooks@7.1.1`** only until a React plugin supports ESLint 10.

### KI-011 — Product-showcase fixtures (verify in git)

- Paths: `examples/product-showcase/scene.v1-export.json` (real M1 export), `scene.v2-target.json` (v2 car + torus fixes). **Owner committed 2026-12-07** per acceptance of decision 0011. **Docs verification at HEAD `1953b82`:** directory and paths were **not** in `git ls-files` and not on disk—pull/sync and run `git ls-files examples/product-showcase/` before M2.2. Do not use synthetic stand-ins labeled as the M1 export.

### KI-012 — Settings/camera/light edits still full-rebuild the viewport

- Per decision 0007, `sceneNeedsRebuild` still disposes the handle for settings/cameras/lights/activeCamera changes. Add/remove/replace/reparent patch incrementally again after `0014-scene-bridge-lifecycle`. M2 may add finer-grained light/camera patches (decision 0011 M2.6).

### KI-002 — MASTER_PROMPT bootstrap (verify in git)

- **Owner committed the full `docs/ai/MASTER_PROMPT.md` 2026-12-07** per decision 0011 acceptance. **Docs verification at HEAD `1953b82`:** file is still the 12-line setup stub with no sections 5–7. After the full prompt is on the branch, close KI-002 and treat MASTER_PROMPT §§4–7 as primary architecture memory (same substance as README §5–7 for Milestone 2 scope).

## Resolved

### KI-001 — Node vs vitest / nanoid `engines` (resolved 2026-12-07)

Active Node **v26.14.0** satisfies **vitest@5.1.2** and **nanoid@6.0.2** `engines`. Previously failed on v20.20.0.

### KI-003 — `@types/node` vs vitest peer (resolved 2026-12-07)

Pinned **`@types/node@26.6.11`** (Node 26 major) satisfies vite and vitest optional `@types/node` peers at pinned versions.

### KI-006 — Temporary Studio viewport lights (resolved 2026-12-07)

- Removed with M1.13; document lights come from `buildScene` / `SceneHandle`.

### KI-013 — Studio typecheck fails: gizmo commit omits `object3D` (resolved 2026-12-07)

- `EditorTransformControls.tsx` now passes `object3D: attached` into `handleTransformDragEnd` so invalid commits can revert the mesh transform.