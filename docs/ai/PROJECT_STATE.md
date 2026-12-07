# Project State

Last updated: 2026-12-07

## Current milestone

M1 – Foundation (status: **in progress** — M1.1–M1.9 complete; M1.10–M1.12 implemented, awaiting manual verification)

## Milestone 1 subtask checklist

- [x] **M1.1** Monorepo + pnpm workspaces + Turborepo + root scripts + `.gitignore`
- [x] **M1.2** Shared strict TypeScript config (`tsconfig` base, path refs)
- [x] **M1.3** ESLint + Prettier (root + package extends)
- [x] **M1.4** `packages/schema` — scene v1 Zod schema + exports (no React/Three)
- [x] **M1.5** Schema unit tests (Vitest): valid/invalid documents
- [x] **M1.6** `packages/core` — serializer, deserializer, factory, ID helpers
- [x] **M1.7** Core round-trip tests (JSON ↔ typed document)
- [x] **M1.8** `packages/runtime` — build scene from document + Vitest suite (Node, no WebGL)
- [x] **M1.9** Runtime browser harness — manual verification done (`implementations/0005-runtime-harness.md`)
- [ ] **M1.10** Studio shell — **implemented, awaiting manual verification** (`implementations/0006-studio-shell.md`)
- [ ] **M1.11** Studio viewport (R3F) — **implemented, awaiting manual verification** (`implementations/0007-studio-viewport.md`)
- [ ] **M1.12** Grid, axes, preview lights — **implemented with M1.11** (`implementations/0007-studio-viewport.md`)
- [ ] **M1.13** Document ↔ viewport sync (patch Three.js by object ID; no full rebuild per change)
- [ ] **M1.14** Create sphere, cube, plane (toolbar or buttons → document)
- [ ] **M1.15** Object selection (click, highlight, `SelectionStore`)
- [ ] **M1.16** Transform controls + serialize/load UI

**M1 verified when:** README §9 Milestone 1 acceptance criteria all checked.

## Milestone 2 backlog (not started)

- **Schema:** cylinder and torus geometry; point and spot lights with position; materials field on meshes.
- **Schema versioning:** document shape may change **without** `schemaVersion` bump only until the first Studio export ships in **M1.16**; after that, changes require a core migration step.

## Last completed work

M1.9 runtime browser harness — `implementations/0005-runtime-harness.md`

## Next step

Manual verification of M1.10–M1.12 Studio shell + viewport. **Do not start M1.13** until signed off.

## Index (implementations)

0001 monorepo · 0002 schema · 0003 core · 0004 runtime · 0005 harness · 0006 studio shell · 0007 viewport (`docs/ai/implementations/`)

## Latest session

`sessions/2026-12-07-s11.md`