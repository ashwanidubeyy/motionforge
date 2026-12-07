# 0014-m2-0 – Milestone 2.0 typecheck and SceneBridge baseline

Date: 2026-12-07
Milestone: M2.0
Status: complete (owner manual sign-off 2026-12-07)

## Objective

Meet decision 0011 M2.0 before schema work: studio typecheck (KI-013), documented SceneBridge root cause, testable handle lifecycle, mesh-aware `checkSync`, incremental add/remove per decision 0007, and rebuild postconditions for gizmo/outline/camera/dispose.

## Requirement audit (vs prior `0014-scene-bridge-lifecycle.md`)

| Req | Status | Evidence |
| --- | --- | --- |
| **(a) KI-013** | Satisfied | `EditorTransformControls.tsx` passes `object3D: attached`; `transform-commit-guard.test.ts` → `"returns a revert instruction…"` asserts `mesh.scale.x` restored via `object3D`; `pnpm --filter @motionforge/studio typecheck` exit 0 (verification below). |
| **(b) Root cause** | Satisfied | **Already exists:** stale `syncedDocumentRef` (D0) while handle **H** built from D1 → `diff(D0,D1)` → `add` → `addObject` twice on **H**. **Not primary:** StrictMode alone. **Also:** same-handle dispose on effect cleanup → empty viewport. Doc: this file §Root cause; test `"throws already exists when patching…"` in `scene-handle-lifecycle.test.ts`. |
| **(c) Lifecycle module** | Satisfied | `scene-handle-lifecycle.ts` + tests: same handle twice; different handle; StrictMode simulate; add/remove/transform sequence; StrictMode preserved-ref / heal test. |
| **(d) checkSync** | Satisfied | `check-sync.ts` + `scene-sync-verification.ts`; tests include disposed handle, objectMap empty, and **`reproduces empty-viewport desync then passes after a fresh handle is built`**. |
| **(e) Incremental add/remove** | Satisfied | `operationsNeedFullRebuild` allows patch; `SceneBridge` `commitPatch` sync apply; `scene-bridge-sync.test.ts` `"allows patch when adding to an empty synced scene"`; decision **0007 still in force** (no superseding full-rebuild workaround). |
| **(f) After rebuild** | Satisfied (code + manual) | Gizmo: `EditorTransformControls` `useSceneStore` subscribe → `syncAttachment()` re-reads `objectMap` (lines 118–130). Outline: `objectChange` / drag → `refreshSelectionOutline()`. Editor camera: `editorCameraEpoch` on `replaceDocument` only (`scene-store.ts`); `ViewportCanvas` key includes epoch. Dispose once: `SceneHandleLifecycleOwner.installForCleanup` on replace; `commitRebuild` does not double-dispose. Runtime dispose spies in `scene-handle-patch.test.ts`. |

## Root cause (event sequence) — requirement (b)

**Duplicate `addObject`**

1. Handle **H** = `buildScene(D1)` (initial state, load, or epoch rebuild).
2. `syncedDocumentRef` still **D0** (subscription/effect ordering, or batched `setBridge` before synced advanced).
3. Store → **D1**; `diff(D0, D1)` emits **`add`** for ids already on **H**.
4. `applyOperations(H, adds)` → `RuntimeSceneHandle.addObject` → **throw: already exists**.

**Fix path:** `planDocumentSync` → `advance-synced` when handle already matches next doc; synchronous `commitPatch` updates `synced` + `handleRef` before the next store event.

**Empty viewport (hierarchy OK)**

1. Lifecycle effect disposed the **same** handle still referenced in React state (StrictMode cleanup), or duplicate install disposed active **H**.
2. Document unchanged; `objectMap` empty / no meshes under `handle.scene`.
3. `checkSync` now flags non-empty document + empty map / missing scene meshes.

## What changed in M2.0 session

- `apps/studio/src/dev/check-sync.test.ts` — empty-viewport reproduce + heal test.
- This implementation doc; `PROJECT_STATE`, `KNOWN_ISSUES`, `CHANGELOG`, session `s20`.
- No schema or new dependencies.

## Files (baseline from 0014 + M2.0)

- `apps/studio/src/viewport/scene-handle-lifecycle.ts`
- `apps/studio/src/viewport/scene-bridge-document-sync.ts`
- `apps/studio/src/viewport/scene-sync-verification.ts`
- `apps/studio/src/viewport/SceneBridge.tsx`
- `apps/studio/src/dev/check-sync.ts`
- `apps/studio/src/viewport/scene-bridge-sync.ts`
- `apps/studio/src/viewport/EditorTransformControls.tsx`
- Tests: `scene-handle-lifecycle.test.ts`, `check-sync.test.ts`, `scene-bridge-document-sync.test.ts`, `scene-bridge-sync.test.ts`, `transform-commit-guard.test.ts`

## Verification (2026-12-07, real output)

```
node -v
v26.14.0

pnpm install --frozen-lockfile
Done in 489ms

pnpm turbo run typecheck lint test
Tasks: 12 successful, 12 total
@motionforge/schema: 14 tests
@motionforge/core: 23 tests
@motionforge/runtime: 16 tests
@motionforge/studio: 93 tests (30 files)

pnpm --filter @motionforge/{schema,core,runtime,studio} typecheck
(all exit 0)

pnpm --filter @motionforge/studio build
✓ built in 407ms

grep -r __motionforgeDev apps/studio/dist
grep __motionforgeDev: zero matches
```

Studio lint: 1 warning (`react-hooks/exhaustive-deps` on `SceneBridge.tsx` subscribe deps), 0 errors.

## Manual verification (owner)

Hard refresh → New scene → add cube/plane/sphere repeatedly (immediate visibility, no `already exists`) → gizmo/outline on selection → orbit → add shape (camera stable) → `checkSync` ok → scale through zero (clean console) → idle CPU low.

## Incomplete

- Owner manual checklist above.
- M2.2 still needs `scene.v1-export.json` / `scene.v2-target.json` in git (`car.json` present; KI-011).

## Related

- Supersedes narrative for M2.0 sign-off: links `implementations/0014-scene-bridge-lifecycle.md` (same code landing).
- `decisions/0011-milestone-2-plan.md` M2.0
- `decisions/0007-document-viewport-sync.md`