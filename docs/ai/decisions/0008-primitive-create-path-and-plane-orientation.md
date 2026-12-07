# 0008 – Single document-write path and plane default orientation

Date: 2026-12-07
Status: accepted

## Context

M1.14 adds toolbar buttons that create primitives. M2 will wrap edits in a command system with undo/redo.

## Decision

- **Single write path:** All Studio UI that mutates the scene document calls `addPrimitiveFromToolbar` in `apps/studio/src/actions/create-primitive.ts`, which uses `createPrimitiveInDocument` → core `addObjectToScene` and then `SceneStore.setDocument`. M2 commands will wrap this function, not duplicate edit logic in components.
- **Plane default:** New planes are created **flat on the ground**: rotation **x = −π/2 radians** (schema Euler XYZ), position **(0, 0, 0)**. Sphere/cube sit at **y = 0.5** so they rest on the grid with default sizes.
- **Naming:** First object uses base label (`Sphere`, `Cube`, `Plane`); repeats use `Sphere 2`, `Sphere 3`, …

## Consequences

- Toolbar and future command palette share one entry point.
- Overlapping placement at the origin is acceptable until M1.16 gizmo / M2 layout tools.