# 0012 – Save, load, reset and dirty tracking (M1.16B)

Date: 2026-12-07
Milestone / task: M1 – step 16B
Status: partial — **implemented, awaiting manual verification**

## Objective

Manual JSON download/open, new scene with confirm, unsaved indicator and beforeunload guard, editor camera reset on full document replace.

## Key paths

- **Whole document replace:** `applyDocumentReplace` in `actions/scene-document-write.ts` (load, reset, dev `loadFixture`).
- **Edits:** `applyDocumentEdit` (primitives, gizmo commit, dev patches).
- **Download:** `prepareSceneDownload` + `triggerBrowserDownload`.
- **Parse:** `parseSceneFileText` → `deserializeScene`.
- **Editor camera:** `editorCameraEpoch` on `replaceDocument`; `ViewportCanvas` key includes epoch; config from `getEditorCameraConfigFromDocument`.

## Gizmo attach fix

Selecting an object no longer runs scale clamp on attach; sanitize runs only while the gizmo is dragging.

## Tests (2026-12-07)

- `pnpm turbo run typecheck lint test`: schema 14, core 23, runtime 16, studio 77 passed.
- `pnpm --filter @motionforge/studio build`: success.
- `grep -r __motionforgeDev apps/studio/dist`: zero matches.