# Project State

Last updated: 2026-12-07

## Current milestone

**Milestone 2 – Professional editor: accepted, not started.**

Plan: `decisions/0011-milestone-2-plan.md` (status: **accepted**, owner 2026-12-07).

Milestone 1 closed (`implementations/0013-milestone-1-verification.md`).

## Milestone 2 checklist

Detail in decision 0011. Start coding only after owner confirms showcase files + `MASTER_PROMPT.md` on branch (`git ls-files`).

- [ ] **M2.0** Bridge baseline: KI-013, lifecycle module + Node tests, checkSync meshes, 0013 honesty note
- [ ] **M2.1** Schema v2, migration, validation tests (materialId, id uniqueness, cylinder height)
- [ ] **M2.2** Showcase fixtures in git → migrate v1 export; v2 car + palette
- [ ] **M2.3** Runtime cylinder, torus, group
- [ ] **M2.4** Runtime shared materials
- [ ] **M2.5** Runtime point, spot, directional pose
- [ ] **M2.6** Id patch non-transform edits (KI-012)
- [ ] **M2.7** `@motionforge/editor` commands + history
- [ ] **M2.8** Studio executor; one gizmo undo per drag
- [ ] **M2.9** Hierarchy: rename, delete, group, reparent, show, hide
- [ ] **M2.10** Selection: object | light | camera; hierarchy sections; light helpers
- [ ] **M2.11** Inspector: transform + geometry (degrees)
- [ ] **M2.12** Inspector: materials, lights, cameras, background
- [ ] **M2.13** localStorage autosave (owner-approved)
- [ ] **M2.14** Toolbar: cylinder, torus, point, spot lights
- [ ] **M2.15** Car scene Studio + harness; palette acceptance
- [ ] **M2.16** Remove DEV hook (KI-008)
- [ ] **M2.17** Playwright smoke; gizmo drag time-boxed (KI-004)

## Next step

Verify owner commit: `git ls-files examples/product-showcase/` and full `docs/ai/MASTER_PROMPT.md`. Then first M2 coding session: **M2.0** sign-off (much may exist in `0014`) → **M2.1**.

## Blockers

- Showcase JSON + full MASTER_PROMPT **not** at HEAD `1953b82` in last docs verification; owner reports committed—re-verify before M2.2.

## Index

| # | Slug |
|---|------|
| 0013 | milestone-1-verification |
| 0014 | scene-bridge-lifecycle |
| decision 0011 | milestone-2-plan |

## Latest session

`sessions/2026-12-07-s19.md`