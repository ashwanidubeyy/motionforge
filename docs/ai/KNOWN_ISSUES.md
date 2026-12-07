# Known issues

Last updated: 2026-12-07 (Phase B re-check, Node 26)

## Open

### KI-002 — Incomplete memory bootstrap

- `MASTER_PROMPT.md` is still the memory-setup stub, not the full product prompt.

## Resolved

### KI-001 — Node vs vitest / nanoid `engines` (resolved 2026-12-07)

Active Node **v26.14.0** satisfies **vitest@5.1.2** and **nanoid@6.0.2** `engines`. Previously failed on v20.20.0.

### KI-003 — `@types/node` vs vitest peer (resolved 2026-12-07)

Pinned **`@types/node@26.6.11`** (Node 26 major) satisfies vite and vitest optional `@types/node` peers at pinned versions.