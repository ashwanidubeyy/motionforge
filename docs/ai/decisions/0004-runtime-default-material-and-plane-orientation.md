# 0004 – Runtime default material and plane orientation

Date: 2026-12-07  
Status: accepted

## Context

Scene schema v1 defines mesh geometry and transforms but **no material fields**. The runtime must render meshes for M1.8 without inventing schema.

## Plane orientation

Three.js `PlaneGeometry(width, height)` lies in the **XY plane** with the face normal along **+Z** (default). Document rotation (radians, Euler XYZ) orients the plane in world space—for example a ground plane often uses rotation.x ≈ −π/2.

## Default material

**Decision:** One shared `MeshStandardMaterial` per `SceneHandle` / build instance (tracked by `ResourceManager`, disposed once on `dispose()`). All meshes reference this material until Milestone 2 adds document-driven materials.

**Trade-off:** No per-object material yet; acceptable for M1 primitives only.

## Directional light position

Schema v1 provides color and intensity only. Runtime places `DirectionalLight` at `(5, 10, 7)` as a fixed default (not serialized).

## removeObject with children

Removing a mesh removes **the entire descendant subtree** (Three.js `traverse`, children removed first). Each removed mesh’s **geometry** is disposed; the **shared** default material is not disposed until `dispose()` on the handle.

## After dispose

`getObject` returns `undefined`. `applyTransform`, `addObject`, `removeObject`, and `setAspect` are **no-ops** (no throw). A second `dispose()` is safe.

## buildScene errors

`buildScene` returns `BuildSceneResult` (not throws) for unsupported camera/light types or missing active camera.

## Consequences

- M1.13 patching updates transforms only; material changes wait for schema + runtime updates in M2.
- Studio viewport should use the same runtime builder to avoid visual drift.