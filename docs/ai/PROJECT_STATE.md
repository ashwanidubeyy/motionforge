# Project State

Last updated: 2026-12-09

## Current milestone

**Milestone 5 implementation recorded** (`implementations/0036-milestone-5-runtime-react-export.md`). Owner sign-off for M5.6 not yet recorded.

## Milestone 5 checklist

- [x] **M5.1** `createMotionForgeApp` + harness refactor (`0036`)
- [x] **M5.2** `@motionforge/react` + `examples/react-minimal` (`0036`)
- [x] **M5.3** `@motionforge/exporter` asset walk + wasm (`0036`)
- [x] **M5.4** Standalone web layout + CLI script (`0036`)
- [x] **M5.5** Studio Export bundle UI (`0036`)
- [ ] **M5.6** owner acceptance (standalone + React example in browser)

## Milestone 4 checklist

- [x] **M4.1–M4.7** (`0035`)
- [ ] **M4.8** owner acceptance (browser parity checklist)

## Next step

Owner: M5.6 manual — unzip export and `npx serve`; `pnpm --filter @motionforge/example-react-minimal dev` for `MotionCanvas`. Optional: `pnpm --filter @motionforge/exporter build:standalone` before export for production-grade bootstrap chunk. Studio **Export bundle** dev route fixed in `0037` (restart dev after pull).

## Latest session

`sessions/2026-12-09-s04.md`

## Index (recent)

| Doc | Topic |
| --- | --- |
| `0038` | Kestrel S1 schema v4 product scene |
| `0037` | Studio export `POST /motionforge/export` Vite route |
| `0036` | M5 runtime app, react, exporter, Studio export |
| `0035` | M4 schema v4, runtime, Studio preview |
| `0016` | M5 plan |