# Project State

Last updated: 2026-12-08

## Current milestone

**Milestone 2.** **M2.12 verified by the owner** (2026-12-08). **M2.13 implemented, awaiting review.** Do not start M2.14.

Plan: `decisions/0011-milestone-2-plan.md`. Patch vs rebuild: `decisions/0012-patch-versus-rebuild.md`.

## Milestone 2 checklist

- [x] **M2.6** id patching + cleanup — verified 2026-12-08
- [x] **M2.7** editor package — verified 2026-12-08
- [x] **M2.8** Studio executor — verified 2026-12-08
- [x] **M2.9** hierarchy commands — verified 2026-12-08
- [x] **M2.10** selection — verified 2026-12-08
- [x] **M2.11** Inspector transform/geometry (`0026`) — verified 2026-12-08
- [x] **M2.12** Inspector materials/lights/cameras/background (`0027`) — verified 2026-12-08
- [ ] **M2.13** localStorage autosave (`0028`) — implemented, awaiting review
- [ ] **M2.14–M2.17** Editor UX

## Owner goal

Open **`examples/product-showcase/car.json`**, see full scene with correct colors, edit with undo.

## Car today

`car.json` is strict v2. Full Inspector edits go through commands and undo. **Autosave** persists to `localStorage` after commits and replace; reload restores via `deserializeScene`.

## Next step

Owner manual checklist in `0028`: edit/New scene → reload; corrupt quarantine + banner; quota warning. Do not start M2.14.

## Latest session

`sessions/2026-12-08-s11.md`