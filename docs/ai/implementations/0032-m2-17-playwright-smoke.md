# 0032 – M2.17 Playwright Studio smoke

Date: 2026-12-08
Milestone / task: M2.17
Status: complete

## Objective

Add Chromium Playwright smoke tests for Studio: add shape, hierarchy select, undo, Download JSON, reload with autosave restore, Open JSON. No `__motionforgeDev`. Gizmo drag excluded per `decisions/0013-m2-17-gizmo-e2e-manual.md`.

## What was implemented

- Root devDependencies `@playwright/test@1.65.2`, `playwright@1.65.2` (exact pins).
- `tests/e2e/playwright.config.ts` — starts or reuses `@motionforge/studio` dev server on port **5173** (`http://localhost:5173`).
- `tests/e2e/studio-smoke.spec.ts` — DEV hook absent; workflow smoke.
- Root script `pnpm test:e2e`.

## Files created or modified

- `package.json` — Playwright deps + `test:e2e`
- `pnpm-lock.yaml` — lockfile updated
- `tests/e2e/playwright.config.ts`
- `tests/e2e/studio-smoke.spec.ts`
- `docs/ai/decisions/0013-m2-17-gizmo-e2e-manual.md`

## How it works (key design, data flow)

Playwright `webServer` runs Studio dev. Tests clear `localStorage` once per test (via `sessionStorage` gate so **reload** still restores autosave). UI actions use accessible names (toolbar, hierarchy `treeitem`, scene file toolbar). Undo uses Meta/Ctrl+Z. Open JSON uses `filechooser` + `examples/product-showcase/scene.v1-export.json`.

**Gizmo:** Not attempted in automation (time-box ~0; decision 0013).

## Public APIs / types added

None (test-only).

## Dependencies added (exact versions)

| Package | Version |
| ------- | ------- |
| @playwright/test | 1.65.2 |
| playwright | 1.65.2 |

Browser binaries: `pnpm exec playwright install chromium` (required once per machine/CI image).

## Verification (real results)

- `node -v`: v26.14.0
- `pnpm install --frozen-lockfile`: OK
- Per-package tests: schema 20, core 37, runtime 40, editor 10, studio 177
- `pnpm turbo run typecheck lint test`: 15/15 OK
- `pnpm --filter @motionforge/studio build`: pass
- `grep -r __motionforgeDev apps/studio/dist || true`: no output
- `pnpm test:e2e`: **2 passed** (10.6s) — DEV hook + workflow smoke

## Incomplete / TODO

- Owner: run `pnpm test:e2e` locally; manual gizmo/visual spot-check in browser.
- CI wiring for e2e (optional follow-up).

## Related docs (decisions, earlier implementations)

- `decisions/0011-milestone-2-plan.md` (M2.17)
- `decisions/0013-m2-17-gizmo-e2e-manual.md`
- `0031-m2-16-remove-dev-hook.md`

## Supersedes (if any)

Narrows KI-004 (smoke automated; full render/gizmo still manual).