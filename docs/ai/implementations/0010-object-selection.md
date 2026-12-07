# 0010 – Object selection (M1.15)

Date: 2026-12-07
Milestone / task: M1 – step 15
Status: **complete** (manual verification 2026-12-07)

## Objective

Click viewport or hierarchy to select; outline + row highlight; no gizmo, delete, rename, undo.

## What was implemented

- `stores/selection-store.ts` + serialization identity test
- `find-document-object-id.ts`, viewport `onClick` + `onPointerMissed`
- `SelectionHighlight` + `selection-outline-helper` (BoxHelper, dispose)
- `bindSelectionDocumentSync`, `useSelectionEscape`
- Hierarchy tree rows (keyboard, `aria-selected`)
- DEV `checkSync().selectedObjectId`, `__motionforgeDev.select(id)`

## Canvas re-render check

- `SceneBridge` does not subscribe to `useSelectionStore`.
- `SelectionHighlight` uses `useEffect` + `store.subscribe` only; render returns a static `<group ref>`.
- Orbit does not touch Zustand → hierarchy rows do not re-render while orbiting.

## Manual-only verification (user)

- Outline visibility, nearest-hit overlap, **orbit-versus-click** (R3F movement threshold + OrbitControls), immediate redraw after select.

## Verification (real results)

```
node -v → v26.14.0
pnpm install --frozen-lockfile → OK
schema 14, core 23, runtime 16, studio 34 tests — all pass
pnpm turbo run typecheck lint test → 12 successful
studio build → OK
grep __motionforgeDev apps/studio/dist → zero matches
```

## Related

- `decisions/0009-object-selection-design.md`