# 0008 – Document ↔ viewport bridge (M1.13)

Date: 2026-12-07
Milestone / task: M1 – step 13
Status: partial — **implemented, awaiting manual verification**

## Objective

Sync Studio viewport to `SceneDocument` via runtime `SceneHandle`: patch by object ID, rebuild only when required. Remove temporary viewport lights.

## Editor vs document camera

The **editor camera** (OrbitControls) is independent of the document camera embedded in the handle. Initial editor pose still comes from `createDefaultScene()`; orbit never calls `setDocument`.

## Grid contrast (M1.13 prep fix)

| Token | Value |
| ----- | ----- |
| `--color-editor-grid-cell` | `#3a4558` |
| `--color-editor-grid-section` | `#5c6d88` |

Drei `Grid`: `cellSize` **0.5**, `sectionSize` **10**, `fadeDistance` **55**, `sectionThickness` **1.2**.

## What was implemented

- `SceneStore` (Zustand), `scene-sync/{diff-scenes,apply-operations}.ts`, `SceneBridge.tsx`
- Core `scene-document-edits.ts` + 5 tests
- Runtime: `replaceObject`, `reparentObject`, `setBackgroundColor` on `SceneHandle`
- Removed `TemporaryLights`; document lights from `buildScene`
- R3F root background synced from `settings.backgroundColor`
- DEV-only `window.__motionforgeDev` (excluded from production via `import.meta.env.DEV`)

## Object IDs for raycast (report only)

Runtime sets `mesh.userData.motionforgeId = documentObject.id` in `ObjectFactory.createMesh`. M1.15 can read this from intersections; no Studio change required.

## Verification (real results)

```
node -v → v26.14.0
pnpm install --frozen-lockfile → Done

core test: 21 passed | runtime: 10 | schema: 14 | studio: 7
turbo typecheck lint test: 12 successful
studio build: exit 0 (chunk warning)
```

**Disposal:** `apply-operations.test.ts` spies `BufferGeometry.dispose` on remove; `handle.dispose` on rebuild.

**StrictMode:** `SceneBridge` disposes via cleanup ref; `handle.dispose` idempotent.

**3D rendering:** manual only (decision 0001).

## Related

- `decisions/0007-document-viewport-sync.md`
- `decisions/0006-editor-camera-and-demand-frameloop.md`