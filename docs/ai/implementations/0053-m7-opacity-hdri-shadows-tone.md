# 0053 – M7 opacity, HDRI, shadows, tone mapping

Date: 2026-12-10
Milestone / task: M7 MVP — README items 5, 26–27, 29, 32
Status: complete

## Objective

Authors can set material opacity, upload an equirect HDRI for image-based lighting, toggle cast/receive shadows, and use ACES Filmic tone mapping with adjustable exposure — all persisted in the scene JSON and reflected in Studio viewport and standalone runtime.

## What was implemented

- Schema: optional `opacity` on standard materials (default `1`); `settings.shadows.enabled` and `settings.toneMapping.exposure`; empty scene defaults shadows on, exposure `1`.
- Editor commands: `setShadows`, `setToneMapping`, `setEnvironment` with undo/redo.
- Runtime: ACES + exposure + shadow map on renderer; PMREM equirect environment; material transparency from opacity; directional/spot shadow maps; mesh shadow cast/receive toggles via scene handle.
- Studio: material opacity slider; scene inspector shadows checkbox, exposure field, HDRI upload/clear (reuses texture blob registry + manifest); `ViewportPresentationSync` applies renderer + environment + shadows on document changes.

## Files created or modified

- `packages/schema/src/scene-schema-v2.ts` – material `opacity`
- `packages/schema/src/scene-settings-v4.ts` – shadow and tone mapping settings
- `packages/schema/src/create-empty-scene.ts` – defaults
- `packages/schema/src/index.ts` – exports
- `packages/editor/src/*` – commands apply/create/types/tests (`SceneDocument` typing fixes)
- `packages/runtime/src/scene-renderer-settings.ts` – renderer presentation (new)
- `packages/runtime/src/scene-environment.ts` – HDRI PMREM (new)
- `packages/runtime/src/material-registry.ts`, `lighting-manager.ts`, `scene-handle.ts`, `motion-app.ts`, `scene-manager.ts`
- `apps/studio/src/viewport/ViewportPresentationSync.tsx` (new)
- `apps/studio/src/actions/scene-environment-edits.ts` (new)
- `apps/studio/src/components/inspector/InspectorMaterialSection.tsx`, `InspectorSceneSection.tsx`
- `apps/studio/src/viewport/scene-sync/diff-scenes.ts`, `apply-operations.ts`, `scene-bridge-hydration.ts`
- `README.md` – M7 gates 5, 26–27, 29, 32 checked

## How it works (key design, data flow)

- Opacity &lt; 1 sets `transparent` and `depthWrite` false on hydrated `MeshStandardMaterial`; maps unchanged.
- `settings.environment` equirect references `mapAssetId` in manifest; Studio resolves blob URLs; runtime loads texture, PMREM-generates env map, assigns `scene.environment` (not background).
- Shadow toggle updates renderer `shadowMap.enabled` and per-mesh `castShadow` / `receiveShadow`; lights configure shadow cameras when enabled.
- Tone mapping is fixed ACES Filmic; only exposure is authored in the document.

## Public APIs / types added

- Schema: `ShadowSettings`, `ToneMappingSettings`, `shadowSettingsSchema`, `toneMappingSettingsSchema`; material `opacity`.
- Editor: `createSetShadowsCommand`, `createSetToneMappingCommand`, `createSetEnvironmentCommand`.
- Runtime: `applyRendererPresentation`, `readShadowsEnabled`, `readToneMappingExposure`, `applyDocumentEnvironment`, `readMaterialOpacity`, environment state helpers.

## Dependencies added (exact versions)

None.

## Verification (real results)

- `pnpm --filter @motionforge/schema typecheck` — pass
- `pnpm --filter @motionforge/runtime typecheck` — pass
- `pnpm --filter @motionforge/editor typecheck` — pass
- `pnpm --filter @motionforge/studio typecheck` — pass
- `pnpm --filter @motionforge/schema test` — 30 passed
- `pnpm --filter @motionforge/runtime test` — 59 passed (mock renderer without `shadowMap` guarded)
- `pnpm --filter @motionforge/editor test` — 19 passed
- `pnpm --filter @motionforge/studio lint` — fail (pre-existing issues in HierarchyPanel, TopBar, MeshEditOverlay, etc.; `ViewportPresentationSync` unused import fixed)
- manual check: not run in this session (recommend: opacity on box over plane, shadows toggle, exposure 0.5–2, HDRI on metal sphere)

## Incomplete / TODO

- HDRI bytes share same sessionStorage caveats as textures (KI-019); export bundle for sharing.
- Studio lint debt unrelated to this slice remains.

## Related docs (decisions, earlier implementations)

- `0052-m7-texture-upload-studio.md` — asset upload registry and manifest
- KI-014 — metals need environment to read well

## Supersedes (if any)

None.