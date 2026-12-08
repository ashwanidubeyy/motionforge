# Project State

Last updated: 2026-12-08

## Current milestone

**Milestone 2.** **M2.14 verified by the owner** (2026-12-08). **M2.15 implemented, awaiting owner browser verify.** Do not start M2.16.

Plan: `decisions/0011-milestone-2-plan.md`. Patch vs rebuild: `decisions/0012-patch-versus-rebuild.md`.

## Milestone 2 checklist

- [x] **M2.6** id patching + cleanup — verified 2026-12-08
- [x] **M2.7** editor package — verified 2026-12-08
- [x] **M2.8** Studio executor — verified 2026-12-08
- [x] **M2.9** hierarchy commands — verified 2026-12-08
- [x] **M2.10** selection — verified 2026-12-08
- [x] **M2.11** Inspector transform/geometry (`0026`) — verified 2026-12-08
- [x] **M2.12** Inspector materials/lights/cameras/background (`0027`) — verified 2026-12-08
- [x] **M2.13** localStorage autosave (`0028`) — verified 2026-12-08
- [x] **M2.14** toolbar cylinder/torus/lights (`0029`) — verified 2026-12-08
- [ ] **M2.15** car showcase acceptance (`0030`) — implemented, awaiting review
- [ ] **M2.16–M2.17** DEV hook removal, e2e

## Owner goal

Open **`examples/product-showcase/car.json`**, see full scene with correct colors, edit with undo.

## Car today

`car.json` is strict v2 (same as `scene.v2-target.json`). Studio Open JSON, inspector, hierarchy, and id-patch sync are covered by `product-showcase-car-acceptance.test.tsx`.

## Next step

Owner manual checklist in `0030`: Open `car.json` in Studio; verify hierarchy, materials, lights, camera; edits + undo/redo; clean console. Do not start M2.16.

## Latest session

`sessions/2026-12-08-s13.md`