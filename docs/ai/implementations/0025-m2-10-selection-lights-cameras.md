# 0025 – Selection for lights and cameras

Date: 2026-12-08
Milestone / task: M2.10
Status: partial (code and tests done; owner manual checklist not done)

## Objective

Generalize selection to `{ kind: "object" | "light" | "camera", id }`, show lights and cameras in the hierarchy, and draw editor-only light helper icons outside the document scene.

## What was implemented

- Selection store holds `selection` and `selections` as `{ kind, id }`. Object Cmd/Ctrl toggle still multi-selects objects for grouping. A light or camera selection replaces that set.
- `pruneSelectionToDocument` drops targets whose id is gone from `objects`, `lights`, or `cameras`.
- Hierarchy sections: Objects, Lights, Cameras. Light and camera rows select that kind. Object rename, visibility, reparent, and delete stay on objects.
- `EditorLightHelpers` builds point, spot, and directional icons in a group named `editor-light-helpers`, sibling of the document scene. Ambient lights have no position, so they have no icon. Icons are not added by `buildScene` and are not written by `serializeScene`. Mesh disposal runs when the group is cleared. Selection scale updates from a store subscription, not from per-frame React state.
- Object outline and the translate/rotate/scale gizmo still attach only when `selection.kind` is `object`. Light position edits stay with the inspector (M2.12). Clicking a helper selects `{ kind: "light", id }`.

## Files created or modified

- `apps/studio/src/stores/selection-store.ts` – selection target state
- `apps/studio/src/selection/selection-document-sync.ts` – prune objects, lights, and cameras
- `apps/studio/src/components/HierarchyPanel.tsx` – Lights and Cameras sections
- `apps/studio/src/constants/ui.ts` – section and kind labels
- `apps/studio/src/viewport/editor-light-helpers.ts` – helper meshes
- `apps/studio/src/viewport/EditorLightHelpers.tsx` – viewport mount outside the document scene
- `apps/studio/src/viewport/ViewportCanvas.tsx` – mounts the helper group
- `apps/studio/src/viewport/SceneBridge.tsx`, `SelectionHighlight.tsx`, `EditorTransformControls.tsx`, `dev/motionforge-dev-hook.ts` – object selection reads the new shape

## How it works (key design, data flow)

`select({ kind, id })` writes the store. Hierarchy clicks and viewport mesh clicks pass `kind: "object"`. Light and camera rows, and helper mesh clicks, pass their own kind. `applyDocumentEdit` calls `pruneSelectionToDocument` so a deleted id clears even before React effects. Helper meshes live on the editor root (`motionforgeEditorOnly`), never under the `Scene` produced by `buildScene`.

## Public APIs / types added

- `SelectionKind`, `SelectionTarget`, `selectionIdentityChanged`, `objectIdOfSelection` in `apps/studio/src/stores/selection-store.ts`

## Dependencies added (exact versions)

None.

## Verification (real results)

- `node -v` → `v26.14.0`
- `pnpm install --frozen-lockfile` → Done in 439ms
- `pnpm turbo run typecheck lint test` → **15 successful, 15 total**
  - schema: typecheck, lint, **20** tests
  - core: typecheck, lint, **37** tests
  - editor: typecheck, lint, **10** tests
  - runtime: typecheck, lint, **40** tests
  - studio: typecheck, lint, **131** tests (was 120)
- `pnpm --filter @motionforge/studio build` → built in 733ms
- `grep -r __motionforgeDev apps/studio/dist` → no matches (exit 1)

Browser check on `http://localhost:5173` (dev server already running): hierarchy shows Objects, Lights (ambient, directional), and Cameras (perspective, active camera). Clicking directional selects that row. Clicking the active camera selects it and clears the light. Adding a cube and selecting it attaches the object gizmo. The live editor root contains `editor-light-helpers` with one directional mesh at `(5, 10, 7)` and `motionforgeEditorOnly`. That group is not a child of the document scene. The default camera looks at the origin, so that icon is outside the initial view; orbit upward to see it. Ambient has no icon.

## Incomplete / TODO

Owner manual checklist: select lights and cameras in the hierarchy, orbit to see the directional helper, download JSON and confirm the helper is absent, delete a selected light or object and confirm selection prunes.

Do not start M2.11.

## Related docs

- `0024-m2-9-hierarchy-commands.md`
- `decisions/0011-milestone-2-plan.md` (M2.10)

## Supersedes (if any)

None. Object selection behavior from `0010-object-selection.md` remains for `kind: "object"`.
