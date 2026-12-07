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

### KI-011 — Product-showcase fixture names (M2.2)

- In git: `examples/product-showcase/car.json`, `docs/ai/MASTER_PROMPT.md` (858 lines). **Still missing for M2.2:** `scene.v1-export.json`, `scene.v2-target.json` per decision 0011. Do not label `car.json` as the official v1 export unless renamed/duplicated per plan.

### KI-012 — Settings/camera/light edits still full-rebuild the viewport

- Per decision 0007, `sceneNeedsRebuild` still full-rebuilds for settings/cameras/lights/activeCamera. Mesh add/remove/replace/reparent patch incrementally (M2.0, `0014-m2-0-typecheck-and-bridge.md`). Finer light/camera patches: **M2.6**.

## Resolved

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