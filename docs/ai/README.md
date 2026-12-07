# MotionForge AI memory (`docs/ai`)

The repository is the only project memory. Chat history is not trusted.

## Start of every session

1. Read `PROJECT_STATE.md` (milestone, next step, index).
2. Read the latest file in `sessions/`.
3. Read `KNOWN_ISSUES.md` and `DEPENDENCIES.md`.
4. Open `implementations/` or `decisions/` only when the task needs them.
5. State milestone, last work, next step, blockers; wait for approval before coding.

## During work

- Read the implementation doc for code you change (once it exists).
- New architecture choices → new file in `decisions/` from `templates/decision.md`.

## After each task

1. New `implementations/NNNN-short-slug.md` from template.
2. Update `PROJECT_STATE.md`, `CHANGELOG.md` (repo root), issues and deps if needed.
3. End of session → `sessions/YYYY-MM-DD-sNN.md`.
4. Run typecheck, lint, tests; record **actual** output in the implementation doc.

## Key files

| File | Role |
| ---- | ---- |
| `PROJECT_STATE.md` | Entry point |
| `MASTER_PROMPT.md` | Setup stub; product spec lives in root `README.md` |
| `DEPENDENCIES.md` | Exact versions and compatibility |
| `KNOWN_ISSUES.md` | Open bugs and gotchas |
| `implementations/` | One doc per completed subtask |
| `decisions/` | Architecture decisions |
| `sessions/` | Handoff notes |

Commit code and `docs/ai` updates together.