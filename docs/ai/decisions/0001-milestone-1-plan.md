# 0001 – Milestone 1 implementation plan

Date: 2026-12-07  
Status: **accepted** (human approval 2026-12-07)

## Context

MotionForge 3D is pre-development. Milestone 1 establishes `schema`, `core`, `runtime`, and `apps/studio`, scene JSON v1, Studio viewport, serialize/deserialize, and standalone runtime loading.

## Approved choices

| Topic | Decision |
| ----- | -------- |
| Subtask order | M1.1–M1.16 as listed; **M1.1–M1.3** one session; **M1.6 + M1.7** one session |
| Gizmo / transform drag | **B** — Three.js updates live during drag; scene document commits on pointer-up |
| Selection | **A** — `SelectionStore` only; not in scene JSON |
| Runtime testing | **C** — Vitest structural tests + manual runtime harness |
| Zod | **4.6.7** |
| TypeScript | **5.9.3** |

## Viewport sync (M1.13)

The document ↔ viewport bridge **must patch existing Three.js objects by stable object ID** (transform, visibility, geometry swaps when applicable). It **must not** tear down and rebuild the entire scene graph on every document change. Full rebuild is allowed only for initial load or explicit scene replace.

Rationale: performance, stable object references for selection and transform controls, and alignment with “no per-frame React” during drags.

## Options considered (with trade-offs)

(See planning session; choices above are final.)

## Decision

Proceed with Milestone 1 subtasks in `PROJECT_STATE.md`. Packages: only `schema`, `core`, `runtime`, `apps/studio`.

- Scene JSON is source of truth; `SceneStore` mirrors the document.
- Three.js construction in `runtime`; Studio uses R3F with a thin sync bridge per M1.13 rules.
- M1 uses minimal document mutations; full command + undo/redo in Milestone 2.

## Consequences

- Next implementation work after doc/Node phases: **M1.1–M1.3** with installs.
- `@types/node` major should match installed Node LTS after Phase B.