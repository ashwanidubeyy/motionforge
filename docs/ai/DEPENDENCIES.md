# Dependencies

**Status:** installed 2026-12-09. `pnpm install` OK after M4 pins and M5 workspace packages (`@motionforge/react`, `@motionforge/exporter`, `fflate`).

**Approved pins:** TypeScript `5.9.3`, Zod `4.6.7` (human approval 2026-12-07).

**Machine toolchain (Phase B re-check, 2026-12-07):** Node.js `v26.14.0` (`~/.nvm/versions/node/v26.14.0`), pnpm `10.30.3`. nvm `default` → `lts/*` → v26.14.0.

## Pinned versions (one row per package)

| Package | Version | License | Used in |
| ------- | ------- | ------- | ------- |
| three | 0.187.0 | MIT | runtime, studio |
| @types/three | 0.187.0 | MIT | runtime, studio |
| @motionforge/animation | workspace | — | runtime, studio (sampling); depends on schema only |
| @motionforge/schema | workspace | — | core, runtime, editor, animation |
| @motionforge/core | workspace | — | runtime (devDep, tests), studio (camera seed, edits), editor |
| @motionforge/editor | workspace | — | editor package; studio (history, commands) |
| @motionforge/runtime | workspace | — | studio, react, exporter (standalone build) |
| @motionforge/react | workspace | — | examples/react-minimal |
| @motionforge/exporter | workspace | — | studio (export middleware) |
| fflate | 0.8.4 | MIT | exporter, studio (zip) |
| @react-three/fiber | 9.8.2 | MIT | studio |
| @react-three/drei | 10.7.9 | MIT | studio |
| react | 19.3.1 | MIT | studio |
| react-dom | 19.3.1 | MIT | studio |
| @types/react | 19.3.3 | MIT | studio |
| @types/react-dom | 19.3.0 | MIT | studio |
| zustand | 5.1.0 | MIT | studio |
| zod | 4.6.7 | MIT | schema |
| vite | 8.4.1 | MIT | studio, runtime (harness dev/build only) |
| @vitejs/plugin-react | 6.3.1 | MIT | studio |
| tailwindcss | 4.3.5 | MIT | studio |
| @tailwindcss/vite | 4.3.5 | MIT | studio |
| typescript | 5.9.3 | Apache-2.0 | root (all packages) |
| turbo | 2.11.14 | MIT | root |
| vitest | 5.1.2 | MIT | root, schema, core, runtime, studio |
| @playwright/test | 1.65.2 | Apache-2.0 | root (e2e only) |
| playwright | 1.65.2 | Apache-2.0 | root (browser driver for e2e) |
| eslint-plugin-react-hooks | 7.1.1 | MIT | root (Studio ESLint) |
| @testing-library/react | 16.3.3 | MIT | studio |
| @testing-library/user-event | 14.6.1 | MIT | studio (toolbar click tests) |
| @testing-library/dom | 10.4.2 | MIT | studio |
| @testing-library/jest-dom | 8.0.0 | MIT | studio |
| jsdom | 31.0.1 | MIT | studio |
| eslint | 10.16.0 | MIT | root |
| prettier | 3.10.2 | MIT | root |
| typescript-eslint | 8.74.0 | MIT | root |
| @eslint/js | 10.0.1 | MIT | root (flat ESLint config) |
| @types/node | 26.6.11 | MIT | root (Node **26** major) |
| nanoid | 6.0.2 | MIT | core (primitive IDs via factory) |
| @dimforge/rapier3d-compat | 0.21.0 | Apache-2.0 | runtime, studio |
| postprocessing | 6.39.6 | Zlib | runtime |

### @types/node vs vite / vitest peers (pinned package versions)

| Consumer | `@types/node` peer (optional) | `@types/node@26.6.11` |
| -------- | ----------------------------- | ---------------------- |
| vite@8.4.1 | `^20.19.0 \|\| >=22.12.0` | **OK** (`>=22.12.0`) |
| vitest@5.1.2 | `^22.0.0 \|\| >=24.0.0` | **OK** (`>=24.0.0`) |

## `engines.node` vs Node v26.14.0 (exact pins)

Checked 2026-12-07 with `npm view <pkg>@<pin> engines`.

| Package | Pin | engines.node | v26.14.0 |
| ------- | --- | -------------- | -------- |
| vitest | 5.1.2 | `^22.12.0 \|\| ^24.0.0 \|\| >=26.0.0` | OK (`>=26.0.0`) |
| nanoid | 6.0.2 | `^22 \|\| ^24 \|\| >=26` | OK (`>=26`) |
| vite | 8.4.1 | `^20.19.0 \|\| >=22.12.0` | OK |
| eslint | 10.16.0 | `^20.19.0 \|\| ^22.13.0 \|\| >=24` | OK |
| typescript-eslint | 8.74.0 | `^18.18.0 \|\| ^20.9.0 \|\| >=21.1.0` | OK |
| @vitejs/plugin-react | 6.3.1 | `^20.19.0 \|\| >=22.12.0` | OK |
| turbo | 2.11.14 | (none declared) | OK |
| tailwindcss | 4.3.5 | (none declared) | OK |
| @tailwindcss/vite | 4.3.5 | (none declared) | OK |
| three, @react-three/fiber, @react-three/drei, zod, react-dom | various | (none or trivial) | OK |
| react | 19.3.1 | `>=0.10.0` | OK |
| zustand | 5.1.0 | `>=12.20.0` | OK |
| typescript | 5.9.3 | `>=16.20.0` | OK |
| prettier | 3.10.2 | `>=14` | OK |

**Conflicts on v26.14.0:** none for pinned packages.

**Suggested root `engines` for Phase C:** `node`: `>=26.14.0` or `^26.14.0` (to match active LTS); align `.nvmrc` with `26.14.0`.

## Peer compatibility summary

- **@react-three/fiber@9.8.2:** `react` / `react-dom` `>=19 <19.4`, `three` `>=0.156`.
- **@react-three/drei@10.7.9:** `react` / `react-dom` `^19`, `three` `>=0.159`, `@react-three/fiber` `^9.0.0`.
- **vitest@5.1.2:** `vite` `^6.4.0 \|\| ^7.0.0 \|\| ^8.0.0`.
- **@vitejs/plugin-react@6.3.1:** `vite` `^8.0.0`.
- **@tailwindcss/vite@4.3.5:** `vite` `^5.2.0 \|\| ^6 \|\| ^7 \|\| ^8`.
- **typescript-eslint@8.74.0:** `typescript` `>=4.8.4 <6.1.0`, `eslint` `^8.57.0 \|\| ^9 \|\| ^10`.
- **eslint-plugin-react-hooks@7.1.1:** `eslint` includes `^10.0.0`. **`eslint-plugin-react@7.37.5` not adopted** (peer stops at ESLint 9.7).
- **@testing-library/jest-dom@8.0.0:** `vitest` `>=5 <6`; **jsdom@31.0.1** `engines` OK on Node v26.14.0.

## Playwright

Installed in M2.17. `@playwright/test@1.65.2` and `playwright@1.65.2` are root devDependencies in the pinned table and in `pnpm-lock.yaml`. The 2026-12-07 note that they were not installed is obsolete.

## Milestone 3 (2026-12-08)

`@motionforge/animation` workspace package added (`implementations/0033-milestone-3-animation.md`). No npm packages beyond the monorepo. GSAP not used.

## Milestone 4 (installed 2026-12-09)

Pinned in `packages/runtime/package.json` and `apps/studio/package.json` (Rapier for preview bridge). Recorded in pinned table. `implementations/0035-milestone-4-interactions.md`.

Prefer **not** adopting `@react-three/rapier` or `@react-three/postprocessing` for the core runtime path.

## Milestone 5 (installed 2026-12-09)

Workspace packages `@motionforge/react` and `@motionforge/exporter` added. `fflate@0.8.4` pinned for zip export. See `implementations/0036-milestone-5-runtime-react-export.md`.

### Researched, not proposed for install

The plan keeps the inspector on Tailwind 4 and autosave on `localStorage`. These versions are recorded so a later approval can pin them without repeating the lookup.

| Package | Latest stable | License | engines / peers | Note |
| ------- | ------------- | ------- | --------------- | ---- |
| shadcn | 4.24.1 | MIT | `node >=20.18.1` (v26.14.0 OK). No peer deps. Depends on `zod: ^4.2.0` (our `zod@4.6.7` satisfies). | CLI only. Not a runtime library. |
| radix-ui | 1.8.3 | MIT | peers `react` / `react-dom` include `^19` (our `19.3.1` OK). `sideEffects: false`. | Depends on the full `@radix-ui/react-*` set. |
| class-variance-authority | 0.7.1 | Apache-2.0 | no engines, no peers. Depends on `clsx: ^2.1.1`. | |
| clsx | 2.1.1 | MIT | `node >=6` | |
| tailwind-merge | 3.7.3 | MIT | no engines, no peers | |
| lucide-react | 1.88.0 | ISC | peer `react` includes `^19.0.0` (our `19.3.1` OK) | The shadcn v4 sample app pins `0.474.0`, which is older than `latest`. |
| tw-animate-css | 1.4.0 | MIT | no engines, no peers | Describes itself as Tailwind CSS v4 compatible. |
| @radix-ui/react-slot | 1.5.2 | MIT | React 16–19 peer, includes our `19.3.1` | Pulled by `radix-ui@1.8.3` anyway. |
| @radix-ui/react-label | 2.1.19 | MIT | same React peer | |
| @radix-ui/react-slider | 1.6.3 | MIT | same React peer | |
| idb | 8.0.4 | ISC | no engines, no peers | IndexedDB helper. Not used if autosave stays on `localStorage`. |

Raw `npm view` transcripts: `decisions/0011-milestone-2-plan.md`, section “Dependency research”.

## Upgrade policy

Upgrade the 3D stack (three, R3F, drei) together on a branch with full tests. Record installs with date and lockfile commit. Mark **installed** only after `pnpm-lock.yaml` exists.