# 0052 – M7 texture upload and map assignment in Studio

Date: 2026-12-09
Milestone / task: M7 MVP — texture upload (README items 13–14, normal assign 7)
Status: complete

## Objective

Let authors upload PNG/JPEG/WebP textures in Studio and bind them to PBR map slots (base, roughness, metalness, normal) on mesh materials, with viewport preview and standalone export bundling.

## What was implemented

- Editor commands: `upsertAssetManifestEntry`, `removeAssetManifestEntry` with undo/redo.
- Schema helpers: `portableTextureAssetUri`, `MATERIAL_TEXTURE_MAP_ASSET_FIELDS`.
- Runtime hydration: `resolveAssetUri` override; `resolveStandardMaterialForHydration`; sRGB/linear color spaces; sync maps onto live mesh materials; ignore errors after cancelled hydration generation.
- Studio: upload registry (blob URLs + **sessionStorage** bytes for same-tab reload), inspector upload/clear per map slot, transaction commits (manifest + material fields).
- Viewport: `refreshAssets` diff op re-runs hydration when `assetManifest` changes.
- Standalone export: POST `studioTextureAssets` payloads; Vite export middleware stages bytes before `@motionforge/exporter` runs.

## Studio usage (author workflow)

1. Select a **mesh** (not a group/light).
2. Inspector → **Material** → map slot → **Upload** (PNG, JPEG, or WebP).
3. Optional: **Clear** removes the slot, manifest entry (if unused), and session copy.
4. Edits to a **shared** material auto-clone to a per-object copy when needed (same rule as color/roughness).
5. Set material **Color** to `#ffffff` when using a base color map if the albedo looks too dark (gray multiplies with the map).
6. **Export bundle** (Scene menu) ships images in the zip. **Download JSON** alone does not embed textures.

## Map slots — what to upload in production

| Slot | Real-life use | Caveats |
| --- | --- | --- |
| **Base color map** | Product label, wood grain, fabric, branding | Any photo OK; prefer sRGB albedo (not lighting baked in). |
| **Roughness map** | Gloss vs matte regions | **Grayscale only**; color photos give nonsense roughness. |
| **Metalness map** | Metal vs plastic mask | **Grayscale only**; white = metal. Color photos + no HDRI → flat dark gray (KI-014). |
| **Normal map** | Fine surface detail without geometry | Use a real tangent-space normal map; random images load but shading breaks. |

Unsupported for upload: SVG, HEIC, PDF, etc. → viewport banner `Failed to load texture`.

## Persistence and sharing (real-life scenarios)

| Scenario | Behavior |
| --- | --- |
| Same browser tab, refresh | Textures restored from **sessionStorage** when manifest URIs match (`restoreUploadedTexturesForDocument`). |
| New tab / another machine | URIs in JSON only; **re-upload** or use a project that includes files on disk + relative paths. |
| Autosave (`localStorage`) | Stores scene JSON + manifest paths, **not** image bytes in the autosave envelope. |
| Email / git **JSON only** | Receiver must re-attach textures or use **Export bundle**. |
| CI / CLI export | Works when assets are real paths under `projectRoot`; Studio uploads must be exported via bundle POST staging. |

## Files created or modified

- `packages/schema/src/material-texture-maps.ts`, `asset-manifest.ts`, `index.ts`, `__tests__/asset-manifest.test.ts`
- `packages/editor/src/command-types.ts`, `create-command.ts`, `apply-command.ts`, `payload-equal.ts`, `index.ts`, `asset-manifest-commands.test.ts`, `create-hierarchy-command.ts`
- `packages/runtime/src/scene-asset-hydrator.ts`, `material-registry.ts`, `scene-handle.ts`
- `apps/studio/src/assets/uploaded-texture-registry.ts`
- `apps/studio/src/actions/material-texture-edits.ts`, `run-scene-export.ts`
- `apps/studio/src/components/inspector/InspectorTextureMapField.tsx`, `InspectorMaterialSection.tsx`
- `apps/studio/src/viewport/SceneBridge.tsx`, `scene-bridge-hydration.ts`, `scene-sync/diff-scenes.ts`, `apply-operations.ts`
- `apps/studio/vite-export-plugin.ts`
- `apps/studio/src/constants/ui.ts`

## How it works (key design, data flow)

1. User picks an image; Studio registers bytes + blob URL and writes `assetManifest` entry with portable URI `./assets/{id}-{filename}`; bytes mirrored to sessionStorage keyed by asset id.
2. Material map field updated in the same undo transaction (manifest upsert + `setMaterial` fields).
3. Document diff emits `refreshAssets` and/or `updateMaterial`; `SceneBridge` calls `restoreUploadedTexturesForDocument` then hydrates with `studioResolveAssetUri` (blob before relative path).
4. Hydration applies textures on registry materials and copies maps onto mesh material instances when they differ (e.g. mesh-edit preview clones).
5. Export collects in-memory bytes and sends base64 to the dev export route, which writes a staging tree so the exporter copies real files into the zip.

## Public APIs / types added

- `createUpsertAssetManifestEntryCommand`, `createRemoveAssetManifestEntryCommand`
- `portableTextureAssetUri`, `MaterialTextureMapAssetField`
- `HydrateSceneAssetsOptions.resolveAssetUri`
- `restoreUploadedTexturesForDocument` (Studio)

## Dependencies added (exact versions)

None

## Verification (real results)

- `pnpm --filter @motionforge/schema typecheck` — exit 0
- `pnpm --filter @motionforge/studio typecheck` — exit 0
- `pnpm --filter @motionforge/runtime typecheck` — exit 0
- `pnpm --filter @motionforge/schema test` — 30 passed
- `pnpm --filter @motionforge/editor test` — 19 passed
- `pnpm --filter @motionforge/runtime test` — 59 passed
- `pnpm --filter @motionforge/studio test` — 221 passed
- `pnpm --filter @motionforge/schema lint` — exit 0
- `pnpm --filter @motionforge/studio lint` — exit 0
- `pnpm --filter @motionforge/runtime lint` — exit 0
- `pnpm --filter @motionforge/editor lint` — exit 1 (`create-hierarchy-command.test.ts` `@typescript-eslint/no-unsafe-member-access` only; prefer-const fixed)
- Manual browser texture upload exercised by owner (torus); metalness/color map misuse and reload issues addressed in this doc

## Incomplete / TODO

- `localStorage` autosave still has no texture bytes (sessionStorage only, same origin/tab). Cross-tab and long-term persistence TBD.
- Drag-and-drop assignment, opacity, HDRI authoring, shadows, tone mapping (remaining M7 MVP items).

## Related docs (decisions, earlier implementations)

- `0039-gltf-model-assets.md` — runtime hydrator and material map fields
- `0018-release-mvp-v1-scope.md` — M7 MVP gates

## Supersedes (if any)

None