# 0012 – Patch versus full rebuild

Date: 2026-12-08
Status: accepted
Supersedes: the full-rebuild rows in `0007-document-viewport-sync.md` (settings, cameras, lights, active camera, background). Transform, add, remove, and reparent behavior from 0007 remains.

## Context

Decision 0007 patched transforms and mesh add/remove/reparent, and full-rebuilt the viewport for settings, cameras, lights, and background (KI-012). A rebuild allocates a new `Scene` and new `Object3D`s, so the transform gizmo and selection outline lose the mesh they were attached to. M2.6 makes non-transform edits patch the existing runtime handle by id.

## Decision

`diffScenes` emits id-level operations. `applyOperations` runs them on the current `SceneHandle`. `SceneBridge` does not call React `setState` when the handle object stays the same. It calls `invalidate()` because the canvas `frameloop` is `demand`. The store subscription stays imperative.

A full rebuild (`dispose` + `buildScene`, and a React state update that swaps the mounted scene) happens only when:

- the document is replaced (`replaceDocument`: Open JSON, New scene), which increments `editorCameraEpoch` and remounts the canvas, resetting the editor orbit camera
- the canvas remounts after WebGL context restore (`canvasSession`)
- the previous and next documents are both non-empty and share no object ids

If any single patch throws, the half-updated handle is disposed, `buildScene` runs on the current document, the viewport message is shown, and `console.error` logs the reason.

The editor orbit camera is snapshotted from the document only when `editorCameraEpoch` changes (`resolveEditorCameraConfig`). Camera field edits update `SceneHandle.camera` (the document camera). They do not change the orbit camera props.

| Change | Path |
| --- | --- |
| `transform` only | `applyTransform` |
| object add (mesh or group) | `addObject`, parents before children |
| object remove | `removeObject`, children before parents |
| `parentId` | `reparentObject` |
| `name` | `renameObject` on the same `Object3D` |
| `visible` | `setObjectVisible` on the same `Object3D` |
| geometry | `replaceGeometry`: new mesh, same id, old geometry disposed once, gizmo and outline reattached |
| `materialId` | `setObjectMaterial` |
| material fields, including a new material record | `updateMaterial` before assignment or add |
| light add | `addLight` |
| light remove | `removeLight` (light and its target leave the scene) |
| light fields, same type | `updateLight` (color, intensity, position, target, distance, decay, angle, penumbra; target `matrixWorld` updated) |
| light type change | `removeLight` then `addLight` |
| active camera fields | `updateCamera` on the document camera |
| `activeCameraId` | `setActiveCamera` on the document camera |
| `settings.backgroundColor` | `setBackgroundColor` plus the R3F root background |
| metadata, `assetManifest`, `rootIds` order alone, inactive camera fields | no runtime operation |
| no shared object ids | full rebuild |
| Open JSON, New scene, WebGL context restore | epoch / canvas remount rebuild; editor orbit camera resets |
| a patch throws | dispose, rebuild from the current document, viewport message, `console.error` |

Operation order in one diff: object removals (deepest first), light removals, material definition updates, object additions (shallowest first), light additions, then reparent, rename, visibility, geometry, material assignment, transform, light field updates, camera update or active-camera switch, background.

Setters are idempotent. `addObject` / `addLight` throw if the id already exists. `removeLight` of a missing id is a no-op. Every patch method returns without throwing after `dispose`.

DEV console methods (`setObjectVisible`, `renameObject`, `setMaterialColor`, `setLightIntensity`, `moveLight`, `setCameraFov`, `setActiveCamera`, `setBackground`) call the same core mutators as future commands. They are removed in M2.16.

## Consequences

- KI-012 is closed: lights, cameras, materials, visibility, name, geometry, and background do not call `buildScene` again. Proven by `apps/studio/src/viewport/scene-sync/id-patch.test.ts`.
- Gizmo reattachment is `syncSceneAttachments` after the patch, reading `objectMap` by id. Visibility and rename keep the same `Object3D`, so the gizmo is not detached. Geometry replacement attaches to the new mesh.
- Sibling order beyond `rootIds` is unchanged.
