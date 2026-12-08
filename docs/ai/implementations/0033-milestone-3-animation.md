# 0033 – Milestone 3 animation

Date: 2026-12-08
Milestone / task: M3.1–M3.8 per `decisions/0014-milestone-3-plan.md`
Status: complete (owner acceptance `0034-milestone-3-acceptance.md`, 2026-12-08)

## Objective

Schema v3 animations, pure sampling package, editor commands, runtime pose apply, Studio timeline/playback, shared fixture, harness transport.

## What was implemented

- `SCHEMA_VERSION = 3` with clips, transform tracks, keyframes, easing enum; v2 preserved in `scene-schema-v2.ts`; v2→v3 migration; cross-ref validation for animation ids and track invariants.
- Workspace `@motionforge/animation`: `resolveClipTime`, `applyEasing`, `sampleClip`.
- Editor animation commands with undo and `deleteObject` track removal.
- Runtime `applyEvaluatedPose` / `restoreRestPose`.
- Studio timeline panel (clips, keyframes, transport), playback rAF without per-frame React state, document resample on animation edits while paused/playing.
- Example `examples/animation-showcase/cube-bounce.v3.json`; runtime harness play/pause/stop.

## Files created or modified

- `packages/schema/src/scene-schema-v2.ts`, `animation-schema.ts`, `animation-cross-ref.ts`, `validate-v2.ts`, v3 tests
- `packages/animation/**` (new package)
- `packages/core/src/migrations/migrate-v2-to-v3.ts`
- `packages/editor/src/animation-*.ts`, command wiring
- `packages/runtime/src/clip-pose.ts`, harness playback
- `apps/studio/src/playback/**`, `TimelinePanel.tsx`, stores, animation actions

## How it works (key design, data flow)

Rest pose stays in the document. Playback samples via `@motionforge/animation` and applies poses on `SceneHandle` only. `diffScenes` ignores animations; playback subscriber re-samples after document changes when not in editing mode.

## Public APIs / types added

- Schema: `SceneAnimations`, `AnimationClip`, `AnimationTrack`, `AnimationKeyframe`, `EasingKind`, `createEmptyAnimations`, `validateSceneDocumentV2`
- Animation: `sampleClip`, `resolveClipTime`, `EvaluatedPose`
- Runtime: `applyEvaluatedPose`, `restoreRestPose`
- Editor: animation `create*Command` helpers

## Dependencies added (exact versions)

- Workspace `@motionforge/animation` (no new npm packages)
- `pnpm-lock.yaml` updated for new workspace importer

## Verification (real results)

- typecheck: pass (`pnpm typecheck`)
- lint: pass (`pnpm lint`; pre-existing `Viewport.tsx` exhaustive-deps warning only)
- tests: pass (`pnpm test` — schema 22, animation 10, core 39, editor 11, runtime 41, studio 181)
- manual check: owner M3.8 checklist — see `0034-milestone-3-acceptance.md`

## Incomplete / TODO

- See `0034` for post-acceptance polish (keyframe drag, per-diamond easing).

## Related docs (decisions, earlier implementations)

- `decisions/0014-milestone-3-plan.md`
- Supersedes planning-only state in `0015-m2-1-schema-v2.md` for current `SCHEMA_VERSION`