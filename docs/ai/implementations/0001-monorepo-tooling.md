# 0001 – Monorepo and tooling (M1.1–M1.3)

Date: 2026-12-07
Milestone / task: M1 – steps 1–3
Status: complete

## Objective

pnpm workspaces + Turborepo, strict TypeScript base, ESLint + Prettier, empty `schema` / `core` / `runtime` / `studio` packages with exact pinned dependencies per `DEPENDENCIES.md`.

## What was implemented

- Root workspace with `packageManager`, `engines.node >=26.14.0`, `.nvmrc` `26.14.0`.
- `turbo.json` tasks: `typecheck`, `lint`, `test`.
- `tsconfig.base.json` with strict options.
- Flat `eslint.config.js` (typescript-eslint type-checked) + `.prettierrc.json`.
- Minimal placeholder `src` in each package; Studio Vite shell (placeholder UI only).
- Two-batch `pnpm install` with exact versions.

## Files created or modified

- `.nvmrc`, `.gitignore`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`, `eslint.config.js`, `.prettierrc.json`, `package.json`, `pnpm-lock.yaml`, `CHANGELOG.md`
- `packages/schema`, `packages/core`, `packages/runtime`, `apps/studio` — `package.json`, `tsconfig.json`, minimal sources
- `docs/ai/DEPENDENCIES.md`, `PROJECT_STATE.md`, `sessions/2026-12-07-s04.md`

## How it works (key design, data flow)

- Tooling runs from root via `pnpm -w exec` in package scripts (`tsc`, `eslint`) so TypeScript and ESLint install only at root.
- Turbo orchestrates parallel `typecheck` / `lint` per workspace package.

## Public APIs / types added

- Placeholder constants only (`SCHEMA_PACKAGE_VERSION`, etc.) — no product APIs.

## Dependencies added (exact versions)

All pins from `DEPENDENCIES.md` plus **`@eslint/js@10.0.1`** at root (required by flat `eslint.config.js`; not optional peer of `eslint` in install tree).

## Verification (real results)

- **Node before install:** `v26.14.0` (after `nvm use 26.14.0`).
- **pnpm install --frozen-lockfile:** exit 0, “Already up to date”.
- **pnpm turbo run typecheck:** 4 successful, 4 total.
- **pnpm turbo run lint:** 4 successful, 4 total (after adding `@eslint/js`).
- **pnpm install** (post batches): exit 0, no peer warnings printed.
- **pnpm ls --depth 0:** see session `2026-12-07-s04.md` for full transcripts.

## Incomplete / TODO

- M1.4 schema Zod definitions not started (per scope).
- Studio `build` script uses local `tsc` without `-w`; `typecheck` script is canonical for CI.

## Related docs (decisions, earlier implementations)

- `decisions/0001-milestone-1-plan.md`

## Supersedes (if any)

(none)