# Project State

Last updated: 2026-12-07

## Current milestone

**Milestone 2 – Professional editor: planning, not started.**

Plan: `decisions/0011-milestone-2-plan.md` (status: **proposed**). Do not implement until the owner approves it.

Milestone 1 is closed (owner sign-off 2026-12-07, `implementations/0013-milestone-1-verification.md`).

## Milestone 2 checklist

Detail, acceptance, and which items share a session: decision 0011. Schema and migration are the feature gate. M2.0 is a typecheck defect on current `main` so later verification is meaningful.

- [x] **M2.0** Studio typecheck: pass `object3D` into the gizmo commit (KI-013, resolved 0014 session)
- [ ] **M2.1** Schema v2 and v1→v2 migration (one session, after M2.0)
- [ ] **M2.2** Car-showcase fixtures (blocked: files are not in the repo, KI-011)
- [ ] **M2.3** Runtime cylinder, torus, and group objects
- [ ] **M2.4** Runtime shared materials and disposal
- [ ] **M2.5** Runtime point, spot, and directional pose
- [ ] **M2.6** Diff/apply id patches for non-transform edits (KI-012)
- [ ] **M2.7** `@motionforge/editor`: commands, history, transactions
- [ ] **M2.8** Studio executor; one undo entry per gizmo drag
- [ ] **M2.9** Hierarchy: rename, delete, group, reparent, show, hide
- [ ] **M2.10** Inspector: transform, geometry, material, light, camera, background
- [ ] **M2.11** Toolbar: cylinder, torus, point light, spot light
- [ ] **M2.12** Car scene in Studio and the runtime harness; save and reload
- [ ] **M2.13** localStorage autosave after committed commands
- [ ] **M2.14** Remove the DEV hook (KI-008)
- [ ] **M2.15** Playwright smoke test (KI-004)

## Next step

Owner reviews decision 0011 and answers the questions there. No packages, schema edits, or installs until then.

## Blockers

- `examples/product-showcase/scene.v1-export.json` and `scene.v2-target.json` are not in the working tree or in git (HEAD `4a49f8c`).
- Decision 0011 recommendations are not approved.

## Index

| # | Slug |
|---|------|
| 0011 | transform-controls |
| 0012 | save-load-reset |
| 0013 | milestone-1-verification |
| 0014 | scene-bridge-lifecycle |
| decision 0011 | milestone-2-plan |

## Latest session

`sessions/2026-12-07-s18.md`
