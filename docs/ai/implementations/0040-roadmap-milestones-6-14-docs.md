# 0040 – Roadmap milestones 6–14 (documentation)

Date: 2026-12-09
Milestone / task: Product planning (post-M5)
Status: complete

## Objective

Record the extended product plan (Milestones 6–14) and expose a living per-feature checklist in the README, superseding the old M6–M8 summary in `MASTER_PROMPT.md` §14.

## What was implemented

- `docs/ai/decisions/0017-product-roadmap-milestones-6-14.md` — canonical feature lists and scope notes.
- `docs/ai/MASTER_PROMPT.md` §14 — milestones 1–14 headlines + pointer to 0017.
- `README.md` — **Product roadmap** section with `[x]` / `[~]` / `[ ]` per item (M1–M14).
- `docs/ai/PROJECT_STATE.md` — index entries and next-step ordering after M5.6 / M4.8.

## Files created or modified

- `docs/ai/decisions/0017-product-roadmap-milestones-6-14.md` — new
- `docs/ai/implementations/0040-roadmap-milestones-6-14-docs.md` — new
- `docs/ai/MASTER_PROMPT.md` — §14 roadmap
- `docs/ai/PROJECT_STATE.md` — milestone pointer
- `README.md` — roadmap checklist
- `CHANGELOG.md` — unreleased note

## Verification (real results)

- typecheck: not run (docs-only)
- lint: not run (docs-only)
- tests: not run (docs-only)
- manual check: reviewed README markers against `0035`, `0036`, `0039`, Studio hierarchy/toolbar/inspector sources

## Incomplete / TODO

- No application work; first **M6** subtask starts after owner signs M5.6 and M4.8.

## Related docs

- `decisions/0017-product-roadmap-milestones-6-14.md`
- `decisions/0016-milestone-5-plan.md`

## Supersedes

- Informal “M6 backend / M7 effects / M8 production” wording in `MASTER_PROMPT.md` §14 (remapped in 0017).