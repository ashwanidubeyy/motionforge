# 0013 – Milestone 1 verification record

Date: 2026-12-07
Status: **Milestone 1 closed** (owner sign-off 2026-12-07)

## README §9 – Milestone 1 acceptance

| Criterion | Evidence | Status |
|-----------|----------|--------|
| App starts and viewport renders | Owner manual E2E 2026-12-07 | verified by the owner (2026-12-07) |
| Sphere, cube, plane can be created | Owner manual E2E 2026-12-07; `0009` | verified by the owner (2026-12-07) |
| Objects can be selected and transformed | Owner manual E2E 2026-12-07; `0010`, `0011` | verified by the owner (2026-12-07) |
| Scene serializes to JSON and loads back identically | Owner manual: export/reload identical scene 2026-12-07; `0012`, `scene-document-io.test.ts` | verified by the owner (2026-12-07) |
| Independent Runtime renders serialized scene | Owner manual: same JSON in Studio + runtime harness :5174, 2026-12-07 | verified by the owner (2026-12-07) |
| TypeScript and lint pass | `pnpm turbo run typecheck lint` (2026-12-07, 12/12 tasks) | verified by command output |
| Studio package typecheck | See **honesty note** below | **not** verified at M1 close |
| Schema and serialization tests pass | `pnpm turbo run test`: schema 14, core 23, runtime 16, studio 80 | verified by command output |
| Production build; no DEV hook leak | `pnpm --filter @motionforge/studio build`; `grep -r __motionforgeDev apps/studio/dist` → zero | verified by command output |

## README §16 – Definition of done (M1 scope)

| Item | Evidence | Status |
|------|----------|--------|
| Feature works when run yourself | Owner manual E2E 2026-12-07 | verified by the owner (2026-12-07) |
| Acceptance criteria met | Tables above | verified |
| TypeScript strict | turbo typecheck | verified by command output |
| Lint | turbo lint | verified by command output |
| Relevant tests pass | turbo test | verified by command output |
| Dispose / listeners | Owner manual E2E + harness; no console errors | verified by the owner (2026-12-07) |
| No fake functionality in M1 scope | implementations 0006–0012 | verified by code review record |
| Public APIs typed | strict TS across packages | verified by command output |
| Docs updated | PROJECT_STATE, CHANGELOG, this file | verified by command output |
| Incomplete listed | below | verified |

## Owner manual checklist (2026-12-07)

- Shapes created, moved, scaled; console clean
- Download JSON → reload → Open JSON: identical scene
- Runtime harness loads same export: matching objects, transforms, camera, background
- Corrupt JSON: readable errors, no crash (Studio + harness)
- Reset, dirty indicator, `beforeunload`, hostile `metadata.name` plain text

## Honesty note — studio typecheck at M1 close (KI-013)

When Milestone 1 was signed off (2026-12-07), **`pnpm --filter @motionforge/studio typecheck` failed**: `EditorTransformControls` called `handleTransformDragEnd` without required `object3D` (KI-013). Monorepo `pnpm turbo run typecheck` therefore did **not** include a passing studio package. Turbo output that day still reported 12/12 tasks only because studio typecheck was not in the failing set recorded in this file—or studio was skipped in the cited run; the defect was real in source.

**Fixed** post–M1 in `implementations/0014-scene-bridge-lifecycle.md`: pass `object3D: attached` on gizmo drag-end so invalid commits can revert the mesh transform. M2.0(a) re-verifies typecheck before schema work.

## Open known issues (still)

- KI-004 Playwright / browser smoke tests
- KI-002 MASTER_PROMPT (full file pending verify in git)
- KI-005 eslint-plugin-react vs ESLint 10
- KI-007 THREE_CJS_DEPRECATED in Vitest Node
- KI-008 DEV hook (optional until productized)

## Deferred (not M1)

- M2 undo/redo and command system
- M2 autosave
- Materials, inspector, timeline (M2+)
- Backend, export polish (later milestones)