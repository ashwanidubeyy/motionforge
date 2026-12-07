# Known issues

Last updated: 2026-12-07 (M1.16A scale guard fix)

## Open

### KI-004 — No automated browser rendering test

- Runtime harness (M1.9) and Studio shell (M1.10) rely on manual browser checks. **Playwright** (or similar) smoke tests are a future item.

### KI-008 — DEV console hook (`window.__motionforgeDev`)

- Temporary debug aid until productized inspector/tools. APIs: `loadFixture`, `addPrimitive`, `removeObject`, `setBackground`, `select`, `checkSync` (includes `selectedObjectId`). Registered only when `import.meta.env.DEV`; not in production bundles.

### KI-010 — Scale-through-zero outline NaN (mitigated 2026-12-07)

- **Fixed in code (M1.16A):** drag-scale clamp + defensive `BoxHelper.update` + outline rebuild on revert. Re-verify in browser after scale-through-zero on all axes.

### KI-009 — Studio edits not undoable; scene not persisted (M1.14)

- Toolbar creates validate through core edits but **no undo/redo** until M2 command system. **No save/load** in UI until M1.16; reload returns an empty default scene.

### KI-007 — THREE_CJS_DEPRECATED in Vitest (Node)

- Studio tests that import R3F/drei trigger Node `THREE_CJS_DEPRECATED` from a transitive CJS `require("three")`. Browser build uses ESM; not a known runtime defect.

### KI-005 — eslint-plugin-react vs ESLint 10

- **`eslint-plugin-react@7.37.5`** peer requires `eslint` `^9.7` max. Studio uses **`eslint-plugin-react-hooks@7.1.1`** only until a React plugin supports ESLint 10.

### KI-002 — Incomplete memory bootstrap

- `MASTER_PROMPT.md` is still the memory-setup stub, not the full product prompt.

## Resolved

### KI-001 — Node vs vitest / nanoid `engines` (resolved 2026-12-07)

Active Node **v26.14.0** satisfies **vitest@5.1.2** and **nanoid@6.0.2** `engines`. Previously failed on v20.20.0.

### KI-003 — `@types/node` vs vitest peer (resolved 2026-12-07)

Pinned **`@types/node@26.6.11`** (Node 26 major) satisfies vite and vitest optional `@types/node` peers at pinned versions.

### KI-006 — Temporary Studio viewport lights (resolved 2026-12-07)

- Removed with M1.13; document lights come from `buildScene` / `SceneHandle`.