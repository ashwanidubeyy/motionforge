# 0031 – M2.16 remove DEV console hook

Date: 2026-12-08
Milestone / task: M2.16
Status: complete

## Objective

Remove `window.__motionforgeDev` (KI-008) and the dev-only registration path. Keep `checkDocumentHandleSync` as a Vitest helper (`apps/studio/src/dev/check-sync.ts`).

## What was implemented

- Deleted `apps/studio/src/dev/motionforge-dev-hook.ts`.
- Removed the `import.meta.env.DEV` dynamic import from `apps/studio/src/main.tsx`.
- No Studio tests referenced the hook; existing suites use stores, commands, and `check-sync` directly.

## Files created or modified

- `apps/studio/src/dev/motionforge-dev-hook.ts` – deleted
- `apps/studio/src/main.tsx` – drop DEV hook bootstrap

## How it works (key design, data flow)

Scene edits use toolbar, hierarchy, inspector, and Open JSON only. Document/handle sync is still validated in unit tests via `checkDocumentHandleSync`, not a browser global.

## Public APIs / types added

None.

## Dependencies added (exact versions)

None.

## Verification (real results)

- `node -v`: v26.14.0
- `pnpm install --frozen-lockfile`: OK
- Per-package tests: schema 20, core 37, runtime 40, editor 10, studio 177 (284 total)
- `pnpm turbo run typecheck lint test`: 15/15 tasks OK
- `pnpm --filter @motionforge/studio typecheck`: pass
- `pnpm --filter @motionforge/studio lint`: 0 errors, 1 existing warning (`Viewport.tsx` exhaustive-deps)
- `pnpm --filter @motionforge/studio build`: pass
- `grep -r __motionforgeDev apps/studio/dist || true`: no output
- Repo-wide `*.ts`/`*.tsx`/`*.js` (excl. `node_modules`, `docs/ai`): no `__motionforgeDev`

## Incomplete / TODO

- Owner manual: dev and prod builds — `window.__motionforgeDev` is `undefined`; scene/inspector/hierarchy/undo still work.
- M2.17 Playwright smoke (not started).

## Related docs (decisions, earlier implementations)

- `decisions/0011-milestone-2-plan.md` (M2.16)
- `0008-document-viewport-bridge.md`, `0020-m2-6-id-patching.md` (historical hook)

## Supersedes (if any)

Closes KI-008 (DEV hook).