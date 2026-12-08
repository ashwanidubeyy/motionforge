# 0034 – Milestone 3 acceptance and timeline UX

Date: 2026-12-08
Milestone / task: M3.0 owner sign-off; post-0033 timeline/playback UX fixes
Status: complete

## Objective

Close Milestone 3 per `decisions/0014-milestone-3-plan.md` after owner manual acceptance; record timeline UX fixes discovered during acceptance (playhead, scrub preview, clip labels, viewport sample vs rest sync).

## What was implemented

- Owner verified M3.8 manual checklist in Studio (clips, keyframes on move/rotate/scale, transport, multi-object clip authoring).
- Studio timeline UX: visible playhead across tracks; `Clip (1)` disambiguation; delete clip; edit while paused; play rewinds when at end (loop once).
- Scrub preview in editing: sample active clip at playhead without writing document; defer `updateTransform` patches during preview; `schedulePreviewClipAtPlayhead` after document/viewport sync.
- Lint cleanup: unused import in `animation-edits.ts`; `ClipDurationInput` remount key (no setState-in-effect).

## Files created or modified

- `apps/studio/src/components/TimelinePanel.tsx`, `timeline/*`, `playback/*`, `viewport/SceneBridge.tsx`, `viewport/scene-bridge-document-sync.ts`
- `apps/studio/src/constants/ui.ts`, `apps/studio/src/actions/animation-edits.ts`

## How it works (key design, data flow)

Rest pose remains in the document; playback and scrub preview call `sampleClip` → `applyEvaluatedPose`. While editing with keyframes on the active clip, `planDocumentSync` omits `updateTransform` ops so rest patches do not stomp sampled scale/position; preview runs on `requestAnimationFrame` after sync. **Stop** restores rest pose on the handle.

## Public APIs / types added

- `schedulePreviewClipAtPlayhead`, `previewClipAtPlayhead`, `deferTransformPatchDuringClipPreview`, `activeClipHasKeyframes`, `clipOptionLabel`

## Dependencies added (exact versions)

- None

## Verification (real results)

- typecheck: pass (`pnpm typecheck`, 2026-12-08)
- lint: pass (`pnpm lint`; studio `Viewport.tsx` exhaustive-deps warning only)
- tests: pass (`pnpm test` — schema 22, animation 10, core 39, editor 11, runtime 41, studio 181)
- manual check: owner sign-off M3 acceptance in Studio 2026-12-08

## Incomplete / TODO

- Keyframe diamond time-drag UI (commands exist).
- Per-keyframe easing picker on each diamond.
- Per-clip playhead memory (optional).
- M2.17 owner gizmo pass unchanged.

## Related docs (decisions, earlier implementations)

- `decisions/0014-milestone-3-plan.md`
- `implementations/0033-milestone-3-animation.md`

## Supersedes (if any)

- Completes owner acceptance noted as open in `0033-milestone-3-animation.md`.