# 0014 – SceneBridge lifecycle root cause and fix

Date: 2026-12-07
Milestone: M1 maintenance (post–M1.16B)
Status: complete

## Root cause (proof)

Two separate bugs caused “already exists”, empty viewport, and missed `checkSync`.

### A – Duplicate `addObject` (“already exists”)

**Mechanism:** `diffScenes(syncedDocument, nextDocument)` emitted `add` when `syncedDocument` lagged behind the live handle.

**Sequence (reproduced in `scene-handle-lifecycle.test.ts`):**

1. `buildScene(D1)` → handle **H** already contains every id in **D1** (e.g. after load, `useState` init, or epoch remount).
2. `syncedDocumentRef` still **D0** (empty default), because the subscription had not advanced the synced snapshot yet (effect ordering, remount, or skipped update).
3. Store (or test) advances to **D1** → `diff(D0, D1)` → only **`add`** operations for each object id.
4. `applyOperations(H, adds)` → `RuntimeSceneHandle.addObject` → **throw: id already exists**.

**Not the primary cause:** React StrictMode double-mount alone (subscriber is torn down on unmount). HMR could widen the stale-sync window but the defect is **stale synced snapshot vs handle built from current store**.

### B – Empty viewport, hierarchy correct

**Mechanism (two triggers):** (1) `installForCleanup` disposed the **same** handle on effect re-run. (2) **React StrictMode** (dev): cleanup called `disposeInstalled()` while `useState` kept the same handle reference — meshes removed, hierarchy unchanged.

**SceneBridge fix:** same-ref install guard; **no dispose on lifecycle effect cleanup** (dispose only on handle *replace* via `installForCleanup`).

**Sequence:**

1. Patch or rebuild installs handle **H** on lifecycle ref and React state.
2. Effect runs `installForCleanup(H)` → dispose previous ref (already **H**) → **H** disposed, meshes removed from GPU graph.
3. Document/store unchanged → hierarchy still lists objects; viewport **empty**.
4. `checkSync` before fix: compared ids but did not flag **“document has objects, objectMap empty”** clearly (now fixed).

### Fix

- `SceneHandleLifecycleOwner`: same reference → no dispose (`scene-handle-lifecycle.ts`).
- `planDocumentSync`: if `operationsNeedFullRebuild` or `!handleMatchesDocument(synced)`, **rebuild** instead of unsafe patch (`scene-bridge-document-sync.ts`).
- **Restored** incremental `add` / `remove` / `replace` / `reparent` per decision 0007 when synced snapshot matches handle ids.
- `handleRef` for zustand subscriber (no stale closure).
- `checkDocumentHandleSync`: explicit empty-map vs non-empty document mismatch.

## Tests (Node, real `SceneHandle`)

`apps/studio/src/viewport/scene-handle-lifecycle.test.ts`:

- same handle installed twice → dispose not called
- different handle → only old disposed
- StrictMode simulate → one live handle, meshes present
- stale sync duplicate-add throws; plan chooses rebuild
- add → add → transform → remove sequence: document ids = objectMap = scene meshes

`apps/studio/src/dev/check-sync.test.ts`: desync and disposed-handle detection.

## After full rebuild (settings / epoch / unsafe patch)

- **Selection outline / gizmo:** `useSceneStore` document change → `syncAttachment()` attaches **new** `Object3D` from fresh `objectMap` (same ids).
- **Editor camera:** still outside handle; `editorCameraEpoch` only bumps on `replaceDocument`; orbit camera not written to document.
- **Dispose:** old handle disposed once via lifecycle when replaced; geometries released via `ResourceManager` on `handle.dispose()`.

## Decision 0007

**Still in force.** Full rebuild only for settings/cameras/lights/activeCamera, wholesale id swap, or **sync/handle mismatch**. Transform and structural mesh edits patch by id. No new decision superseding 0007; the temporary “always rebuild” workaround is removed.

## checkSync gap

Before 0014, `checkDocumentHandleSync` compared document ids to `objectMap` but did **not** surface “document non-empty, `objectMap` empty” (disposed live handle). That is empty-viewport case B: hierarchy reads the store; the registered handle was disposed. Now `check-sync.ts` compares **document ids**, **objectMap keys**, and **mesh userData ids reachable from `handle.scene`**, with an explicit mismatch when objects exist in the document but the map is empty.

## Verification (2026-12-07)

```
node -v → v26.14.0
pnpm install --frozen-lockfile → Done (~484ms)
pnpm turbo run typecheck lint test → Tasks: 12 successful, 12 total
  schema: 14 tests | core: 23 | runtime: 16 | studio: 89 (29 files)
pnpm --filter @motionforge/studio build → ✓ built (~454ms)
grep -r __motionforgeDev apps/studio/dist → zero matches
```

Gizmo commit passes `object3D` (KI-013 resolved in same session).