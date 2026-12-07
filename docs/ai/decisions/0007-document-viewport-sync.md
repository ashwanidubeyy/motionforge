# 0007 – Document ↔ viewport sync (M1.13)

Date: 2026-12-07
Status: accepted

## Context

Studio must reflect `SceneDocument` via `@motionforge/runtime` without rebuilding the full Three.js graph on every edit (decision 0001).

## Change routing

| Document change | Sync path |
| --------------- | --------- |
| `transform` only | `SceneHandle.applyTransform` |
| New mesh object | `addObject` |
| Removed mesh (subtree) | `removeObject` |
| `parentId` only | `reparentObject` |
| `name`, `visible`, `geometry` (or parent + fields) | `replaceObject` (geometry disposed; children reattached) |
| `settings`, `cameras`, `lights`, `activeCameraId` | **Full rebuild** — `dispose` + `buildScene` |
| Background color | Full rebuild (included in `settings`) + R3F **root** `scene.background` set imperatively (nested document `Scene` background is not shown by the renderer) |

Editor grid, axes, and **editor camera** are outside the handle and are never serialized.

## Store and bridge

- **SceneStore** holds plain `SceneDocument` only.
- **SceneBridge** (inside R3F Canvas) uses `useSceneStore.subscribe` (not React selectors) to diff/apply and call `invalidate()` after mutations (`frameloop="demand"`).

## Consequences

- M1.14 UI and dev hook mutate the document through core edit helpers → store → bridge.
- M1.15 selection can map ray hits via `userData.motionforgeId` on meshes (already set by runtime).