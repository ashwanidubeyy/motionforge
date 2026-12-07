# 0013 – Milestone 1 verification record

Date: 2026-12-07
Status: record for owner sign-off (Milestone 1 **not** closed in PROJECT_STATE)

## README §9 – Milestone 1 acceptance

| Criterion | Evidence | Status |
|-----------|----------|--------|
| App starts and viewport renders | `pnpm --filter @motionforge/studio dev`; owner manual | needs manual verification by the owner |
| Sphere, cube, plane can be created | `0014` primitives + RTL tests; owner manual | needs manual verification by the owner |
| Objects can be selected and transformed | `0010`, `0011` + studio tests (77) | needs manual verification by the owner |
| Scene serializes to JSON and loads back identically | `prepareSceneDownload`, `parseSceneFileText`, round-trip test in `scene-document-io.test.ts`; owner E2E checklist | needs manual verification by the owner |
| Independent Runtime renders serialized scene | `pnpm --filter @motionforge/runtime harness:dev` + owner loads same JSON | needs manual verification by the owner |
| TypeScript and lint pass | `pnpm turbo run typecheck lint` (2026-12-07, 12/12 tasks) | verified by command output |
| Schema and serialization tests pass | `pnpm turbo run test`: schema 14, core 23, runtime 16, studio 77 | verified by command output |
| Production build; no DEV hook leak | `pnpm --filter @motionforge/studio build`; `grep -r __motionforgeDev apps/studio/dist` → zero | verified by command output |

## README §16 – Definition of done (M1 scope)

| Item | Evidence | Status |
|------|----------|--------|
| Feature works when run yourself | Owner manual checklist | needs manual verification by the owner |
| Acceptance criteria met | Table above | partial |
| TypeScript strict | turbo typecheck | verified by command output |
| Lint | turbo lint | verified by command output |
| Relevant tests pass | turbo test | verified by command output |
| Dispose / listeners | harness + viewport lifecycle docs | needs manual verification by the owner |
| No fake functionality in M1 scope | implementations 0006–0012 | verified by code review record |
| Public APIs typed | strict TS across packages | verified by command output |
| Docs updated | PROJECT_STATE, CHANGELOG, this file | verified by command output |
| Incomplete listed | below | verified |

## Open known issues (still)

- KI-004 Playwright / browser smoke tests
- KI-002 MASTER_PROMPT stub
- KI-005 eslint-plugin-react vs ESLint 10
- KI-007 THREE_CJS_DEPRECATED in Vitest Node
- KI-008 DEV hook (optional until productized)
- KI-010 scale-through-zero (mitigated; owner re-verify)

## Deferred (not M1)

- M2 undo/redo and command system
- M2 autosave
- Materials, inspector, timeline (M2+)
- Backend, export polish (later milestones)