# 0002 – Scene document flat structure and rotation convention

Date: 2026-12-07  
Status: accepted

## Context

Milestone 1 needs a versioned scene JSON contract shared by Studio, core, and runtime. Decision 0001 requires ID-based patching and command-friendly edits.

## Options considered (with trade-offs)

### Object hierarchy

- **Nested children arrays:** Familiar tree shape; painful for undo commands, ID lookup, and partial patches.
- **Flat record + parentId + rootIds (chosen):** O(1) lookup by id; explicit root draw order; cross-ref validation catches broken links.

### Rotation representation

- **Degrees, Euler XYZ:** Familiar to artists; requires conversion for Three.js and animation math.
- **Radians, Euler XYZ (chosen):** Matches Three.js `Euler` default order; smoother for future interpolation and runtime.

### Group object type in M1

- **Include `group`:** Useful for hierarchy-only nodes.
- **Omit for M1 (chosen):** No grouping UI yet; parentId on meshes is enough. Add `group` in a later schema version when hierarchy commands ship.

## Decision

- Store meshes in `objects: Record<id, MeshObject>` with `parentId` and separate `rootIds` ordering.
- Rotation: **radians**, intrinsic **Euler XYZ** (same as Three.js `Euler` with order `'XYZ'`).
- No `group` type in schema version 1.

## Consequences

- Runtime and Studio bridges map `rotation` directly to Three.js Euler where possible.
- Animation tracks should store radians; any UI in degrees converts at the inspector boundary.
- Future nested hierarchies use `parentId` only until `group` is added with a schema migration.