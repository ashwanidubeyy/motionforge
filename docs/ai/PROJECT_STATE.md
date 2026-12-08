# Project State

Last updated: 2026-12-08

## Current milestone

**Milestone 2.** **M2.2 verified by the owner** (2026-12-08). **M2.6 verified by the owner** (2026-12-08). **M2.6 cleanup verified by the owner** (2026-12-08). **M2.7 implemented, awaiting review.** Do not start M2.8.

Plan: `decisions/0011-milestone-2-plan.md`. Patch vs rebuild: `decisions/0012-patch-versus-rebuild.md` (supersedes the rebuild rows of `0007-document-viewport-sync.md`).

## Milestone 2 checklist

- [x] **M2.0** – **M2.1** – **M2.3** – **M2.5** – **M2.4** – **M2.2** (`0019-m2-2-product-showcase.md`)
- [x] **M2.6** id patching (`0020-m2-6-id-patching.md`) — verified by the owner 2026-12-08. Cleanup (`0021-m2-6-strict-v1-migration.md`) verified by the owner 2026-12-08.
- [ ] **M2.7** editor commands (`0022-m2-7-editor-commands.md`) — implemented, awaiting review
- [ ] **M2.8–M2.17** Editor UX

## Owner goal

Open **`examples/product-showcase/car.json`**, see full scene with correct colors, edit with undo.

## Car today

`car.json` is strict v2. Neon torus `radialSegments` 12 / `tubularSegments` 64. Palette: platform `#2a3350`, body and cabin `#3a4a7a`, wheels `#15151c`, neon `#176bff`. Viewport patches non-transform edits by id (M2.6). Property panels and undo: **M2.7–M2.12**.

## Next step

Review `@motionforge/editor` (`0022-m2-7-editor-commands.md`). Confirm the public API and that `packages/editor/src` has no React or Three.js imports. Do not start M2.8.

## Latest session

`sessions/2026-12-08-s05.md`
