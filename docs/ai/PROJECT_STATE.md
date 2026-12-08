# Project State

Last updated: 2026-12-08

## Current milestone

**Milestone 2.** **M2.11 verified by the owner** (2026-12-08). **M2.12 implemented, awaiting review.** Do not start M2.13.

Plan: `decisions/0011-milestone-2-plan.md`. Patch vs rebuild: `decisions/0012-patch-versus-rebuild.md`.

## Milestone 2 checklist

- [x] **M2.6** id patching + cleanup — verified 2026-12-08
- [x] **M2.7** editor package — verified 2026-12-08
- [x] **M2.8** Studio executor — verified 2026-12-08
- [x] **M2.9** hierarchy commands — verified 2026-12-08
- [x] **M2.10** selection — verified 2026-12-08
- [x] **M2.11** Inspector transform/geometry (`0026`) — verified 2026-12-08
- [ ] **M2.12** Inspector materials/lights/cameras/background (`0027`) — implemented, awaiting review
- [ ] **M2.13–M2.17** Editor UX

## Owner goal

Open **`examples/product-showcase/car.json`**, see full scene with correct colors, edit with undo.

## Car today

`car.json` is strict v2. Full Inspector (transform, geometry, materials, lights, cameras, background) edits go through commands and undo. **M2.13** autosave not started.

## Next step

Owner review M2.12 (`0027`): material, light, camera, background checklist. Do not start M2.13.

## Latest session

`sessions/2026-12-08-s10.md`