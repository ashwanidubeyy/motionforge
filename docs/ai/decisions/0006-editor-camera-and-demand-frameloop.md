# 0006 – Editor camera vs document camera; demand frameloop

Date: 2026-12-07
Status: accepted

## Context

M1.11–M1.12 add a Studio R3F viewport with orbit navigation, grid, and preview lights. The scene JSON already defines a perspective camera. M1.13 will sync document data into the viewport.

## Options considered (with trade-offs)

- **Single camera mirrored in JSON on every orbit:** simple mental model, but violates “document commits on meaningful edits” and would spam undo history.
- **Separate editor camera:** orbit is ephemeral viewport state; document camera remains authoritative for render/export until explicitly edited (future inspector).
- **Continuous `frameloop`:** easiest for controls; wastes GPU when idle.
- **`frameloop="demand"`:** requires invalidation on interaction; Drei `OrbitControls` calls `invalidate()` on change when wired through R3F.

## Decision

- **Editor camera** (R3F `PerspectiveCamera` + Drei `OrbitControls`) is **not** the scene document camera. Initial pose is seeded from `createDefaultScene()` active camera for a consistent default; further orbit/pan/zoom **never** writes to the document (M1.13 bridge will render document objects with this camera as the view).
- Viewport `Canvas` uses **`frameloop="demand"`** and **`dpr={[1, 2]}`**. No `useFrame` loops in M1.11–M1.12.

## Consequences

- M1.13 must not treat editor camera motion as document mutations.
- Manual verification confirms idle CPU and that orbiting still redraws (OrbitControls invalidation).
- 3D rendering is **not** asserted in Vitest (decision 0001); jsdom tests cover WebGL fallback only.