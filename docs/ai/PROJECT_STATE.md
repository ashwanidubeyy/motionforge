# Project State

Last updated: 2026-12-09

## Current milestone

**Milestone 5 implementation recorded** (`implementations/0036-milestone-5-runtime-react-export.md`). Owner sign-off for M5.6 not yet recorded. **GLB/GLTF asset pipeline** recorded in `0039`. **Product roadmap M6–M14** accepted in `decisions/0017-product-roadmap-milestones-6-14.md`; checklist in root `README.md`.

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

1. Owner: **M5.6** manual — unzip export and `npx serve`; confirm a scene with `type: "model"` + `assetManifest` `.glb` in Studio and `MotionCanvas`.
2. When M5.6 and **M4.8** are signed off, start **Milestone 6** per `decisions/0017` (first subtask TBD with owner).

## Latest session

`sessions/2026-12-09-s05.md`

## Index (recent)

| Doc | Topic |
| --- | --- |
| `0017` | Product roadmap milestones 6–14 |
| `0040` | Roadmap docs synced to README |
| `0039` | GLB/GLTF models, material maps, export |
| `0038` | Kestrel S1 schema v4 product scene |
| `0037` | Studio export `POST /motionforge/export` Vite route |
| `0036` | M5 runtime app, react, exporter, Studio export |
| `0035` | M4 schema v4, runtime, Studio preview |
| `0016` | M5 plan |