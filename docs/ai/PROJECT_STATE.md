# Project State

Last updated: 2026-12-08

## Current milestone

**Milestone 2.** **M2.16 complete** (DEV hook removed, `0031`). **M2.17** Playwright smoke is next — not started.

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
- [x] **M2.16** remove DEV hook (`0031`) — code complete; owner browser confirm pending
- [ ] **M2.17** Playwright smoke

## Owner goal

Open **`examples/product-showcase/car.json`**, see full scene with correct colors, edit with undo.

## Car today

`car.json` is strict v2. Studio Open JSON, inspector, hierarchy, and id-patch sync are covered by `product-showcase-car-acceptance.test.tsx`.

## Next step

Owner: `window.__motionforgeDev` undefined in dev/prod; normal editing still works. Then schedule M2.17. Do not start M2.17 until M2.16 browser check is done.

## Latest session

`sessions/2026-12-08-s14.md`