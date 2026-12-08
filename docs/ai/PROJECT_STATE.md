# Project State

Last updated: 2026-12-08

## Current milestone

**Milestone 2.** **M2.9 verified by the owner** (2026-12-08). **M2.10 implemented, awaiting review.** Do not start M2.11.

Plan: `decisions/0011-milestone-2-plan.md`. Patch vs rebuild: `decisions/0012-patch-versus-rebuild.md`.

## Milestone 2 checklist

- [x] **M2.6** id patching + cleanup — verified 2026-12-08
- [x] **M2.7** editor package — verified 2026-12-08
- [x] **M2.8** Studio executor (`0023-m2-8-studio-executor.md`) — verified by the owner 2026-12-08
- [x] **M2.9** hierarchy commands (`0024-m2-9-hierarchy-commands.md`) — verified by the owner 2026-12-08
- [ ] **M2.10** selection model (`0025-m2-10-selection-lights-cameras.md`) — implemented, awaiting review
- [ ] **M2.11–M2.17** Editor UX

## Owner goal

Open **`examples/product-showcase/car.json`**, see full scene with correct colors, edit with undo.

## Car today

`car.json` is strict v2. Toolbar add, gizmo, and hierarchy edits are undoable (M2.8–M2.9). Selection includes lights and cameras (M2.10). Inspector: **M2.11–M2.12**.

## Next step

Owner review M2.10 (`0025-m2-10-selection-lights-cameras.md`): select lights and cameras in the hierarchy, confirm light helpers in the viewport stay out of exported JSON, and confirm selection prunes on delete. Do not start M2.11.

## Latest session

`sessions/2026-12-08-s08.md`
