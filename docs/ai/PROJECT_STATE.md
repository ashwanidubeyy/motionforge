# Project State

Last updated: 2026-12-08

## Current milestone

**Milestone 2.** **M2.7 verified by the owner** (2026-12-08). **M2.8 implemented, awaiting review.** Do not start M2.9.

Plan: `decisions/0011-milestone-2-plan.md`. Patch vs rebuild: `decisions/0012-patch-versus-rebuild.md` (supersedes the rebuild rows of `0007-document-viewport-sync.md`).

## Milestone 2 checklist

- [x] **M2.0** – **M2.1** – **M2.3** – **M2.5** – **M2.4** – **M2.2** (`0019-m2-2-product-showcase.md`)
- [x] **M2.6** id patching (`0020-m2-6-id-patching.md`) — verified by the owner 2026-12-08. Cleanup (`0021-m2-6-strict-v1-migration.md`) verified by the owner 2026-12-08.
- [x] **M2.7** editor commands (`0022-m2-7-editor-commands.md`) — verified by the owner 2026-12-08
- [ ] **M2.8** Studio executor (`0023-m2-8-studio-executor.md`) — implemented, awaiting review
- [ ] **M2.9–M2.17** Editor UX

## Owner goal

Open **`examples/product-showcase/car.json`**, see full scene with correct colors, edit with undo.

## Car today

`car.json` is strict v2. Toolbar add and gizmo commits are undoable (M2.8). Inspector and bulk edits: **M2.9–M2.12**.

## Next step

Owner review M2.8 (`0023-m2-8-studio-executor.md`): primitive add, gizmo drag, one-step undo, redo, replace clears history. Do not start M2.9.

## Latest session

`sessions/2026-12-08-s06.md`
