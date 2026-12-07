# Known issues

Last updated: 2026-12-07 (M1.10 Studio shell)

## Open

### KI-004 — No automated browser rendering test

- Runtime harness (M1.9) and Studio shell (M1.10) rely on manual browser checks. **Playwright** (or similar) smoke tests are a future item.

### KI-005 — eslint-plugin-react vs ESLint 10

- **`eslint-plugin-react@7.37.5`** peer requires `eslint` `^9.7` max. Studio uses **`eslint-plugin-react-hooks@7.1.1`** only until a React plugin supports ESLint 10.

### KI-002 — Incomplete memory bootstrap

- `MASTER_PROMPT.md` is still the memory-setup stub, not the full product prompt.

## Resolved

### KI-001 — Node vs vitest / nanoid `engines` (resolved 2026-12-07)

Active Node **v26.14.0** satisfies **vitest@5.1.2** and **nanoid@6.0.2** `engines`. Previously failed on v20.20.0.

### KI-003 — `@types/node` vs vitest peer (resolved 2026-12-07)

Pinned **`@types/node@26.6.11`** (Node 26 major) satisfies vite and vitest optional `@types/node` peers at pinned versions.