# Project State

Last updated: 2026-12-08

## Current milestone

**Milestone 2.** **M2.17 complete** (Playwright smoke, `0032`). M2 owner checklist + optional CI e2e wiring remain.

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
- [x] **M2.15** car showcase acceptance (`0030`) — verified 2026-12-08
- [x] **M2.16** remove DEV hook (`0031`) — verified 2026-12-08
- [x] **M2.17** Playwright smoke (`0032`) — code complete; owner e2e + browser spot-check pending

## Owner goal

Open **`examples/product-showcase/car.json`**, see full scene with correct colors, edit with undo.

## Car today

`car.json` is strict v2. Studio Open JSON, inspector, hierarchy, and id-patch sync are covered by `product-showcase-car-acceptance.test.tsx`.

## Next step

Owner: `pnpm exec playwright install chromium` (once), `pnpm test:e2e`, manual gizmo/visual pass. Milestone 2 checklist in `0011`.

## Latest session

`sessions/2026-12-08-s15.md`