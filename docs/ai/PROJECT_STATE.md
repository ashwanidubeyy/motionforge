# Project State

Last updated: 2026-12-07

## Current milestone

M1 – Foundation (status: **in progress** — M1.1–M1.9 complete; M1.10 implemented, awaiting manual verification)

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
- [ ] **M1.11** Studio viewport — R3F `Canvas`, perspective camera
- [ ] **M1.12** Grid, axes helper, ambient + directional light
- [ ] **M1.13** Document ↔ viewport sync (patch Three.js by object ID; no full rebuild per change)
- [ ] **M1.14** Create sphere, cube, plane (toolbar or buttons → document)
- [ ] **M1.15** Object selection (click, highlight, `SelectionStore`)
- [ ] **M1.16** Transform controls (drag in Three.js, commit transform on release) + serialize/load UI

**M1 verified when:** README §9 Milestone 1 acceptance criteria all checked.

## Milestone 2 backlog (not started)

- **Schema:** cylinder and torus geometry; point and spot lights with position; materials field on meshes.
- **Schema versioning:** document shape may change **without** `schemaVersion` bump only until the first Studio export ships in **M1.16**; after that, changes require a core migration step.

## Last completed work

M1.9 runtime browser harness — `implementations/0005-runtime-harness.md`

## Next step

**M1.10** — manual Studio shell verification; then mark complete. **Do not start M1.11** until M1.10 is signed off.

## Session grouping (approved)

- **M1.1–M1.3** in one session (monorepo, TS, lint + installs).
- **M1.6 + M1.7** in one session (core + round-trip tests).

## Blockers / open questions

- None for toolchain.

## Index

### Implementations

- 0001 – monorepo tooling – `implementations/0001-monorepo-tooling.md`
- 0002 – scene schema v1 – `implementations/0002-scene-schema-v1.md`
- 0003 – core serialization – `implementations/0003-core-serialization.md`
- 0004 – runtime scene builder – `implementations/0004-runtime-scene-builder.md`
- 0005 – runtime browser harness – `implementations/0005-runtime-harness.md`
- 0006 – studio shell – `implementations/0006-studio-shell.md` (partial)

### Decisions

- 0001 – Milestone 1 plan – `decisions/0001-milestone-1-plan.md`
- 0002 – Flat structure and rotation – `decisions/0002-scene-document-flat-structure-and-rotation.md`
- 0003 – Core migration and results – `decisions/0003-core-migration-and-result-types.md`
- 0004 – Runtime material and plane – `decisions/0004-runtime-default-material-and-plane-orientation.md`
- 0005 – Defer shadcn and React Router – `decisions/0005-defer-shadcn-and-react-router.md`

### Latest session

- `sessions/2026-12-07-s10.md`