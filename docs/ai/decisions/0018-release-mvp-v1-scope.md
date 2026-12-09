# 0018 – Release MVP v1.0 scope

Date: 2026-12-09
Status: **accepted**

## Context

The full roadmap (Milestones 1–14 in `decisions/0017`) describes a long-term product. For a **first public release**, the team needs a bounded slice where users can produce **professional-looking 3D scenes and models**, export them, and embed them—without cloud accounts, marketplace, or AI.

Milestones **1–5** are largely implemented in code; **M4.8** and **M5.6** owner acceptance remain open. **Milestone 6** object-creation and scene-management items are mostly done; **geometry editing** is early. **Milestone 7** look development is the main gap for “release quality” product visuals.

## Options considered (with trade-offs)

| Option | Pros | Cons |
| --- | --- | --- |
| **A. MVP = all of M6 + M7** | Maximum modeling + lookdev | Long delay; boolean/modifiers are heavy |
| **B. MVP = ship M5 only** | Fast | Imported GLB + primitives lack in-editor polish and texture/env workflow |
| **C. MVP = M5 acceptance + M6 essentials + M7 essentials** | Credible product/showcase quality; defers platform features | Still substantial mesh + texture work |

## Decision

Adopt **option C** — **Release MVP v1.0**:

1. **Ship on self-hosted workflow only:** local JSON, autosave, **Export bundle**, `@motionforge/react`, CLI export. No Milestone 10–14 for v1.0.
2. **Keep animation & interactions** at the current M3–M4 baseline (scroll, click, hover, clips). Advanced M8 timeline/editor polish is **post-MVP**.
3. **M6 for MVP** — everything in roadmap **§A** and **§E** that is already `[x]`, plus this **geometry minimum**:
   - Edit mode stable on primitives and imported meshes (indexed buffers).
   - Vertex, edge, and **face** selection.
   - Move selected geometry (gizmo or consistent nudge).
   - **Delete** selected geometry.
   - **Extrude** faces (single-step extrude acceptable for v1).
   - **Normals** display or recalculate after edits (basic `computeVertexNormals` path).
   - **Not MVP:** booleans, modifier stack, inset/bevel/loop cut, subdivision modifier, custom primitive builder.
4. **M7 for MVP** — materials and lighting sufficient for product showcases:
   - **Texture upload** and assignment (base, roughness, metalness, normal) in Studio.
   - **Opacity / transparency** on materials.
   - **HDRI / environment map** authoring in Studio (runtime already partial).
   - **Shadow** toggle and baseline quality on directional/spot.
   - Improved **tone mapping** preset (single reasonable default + exposure).
   - **Not MVP:** displacement, clearcoat, transmission/glass stack, DOF, SSAO, material marketplace library.
5. **M5 for MVP** — close **M5.6** acceptance; improve **GLB model** authoring in Studio (import/parent/replace, material slots) on top of runtime load/export (`0039`).
6. **M4 for MVP** — close **M4.8** browser acceptance checklist.
7. **M9 for MVP** — **optional:** existing gravity, bloom, and particle burst are enough; no new physics/VFX blockers for v1.0.

Living checkboxes: root `README.md` sections **Release MVP (v1.0)** and **MVP gate** under each milestone.

## Consequences

- Implementation work should prioritize README **MVP subset** items before non-MVP roadmap lines in the same milestone.
- Post-MVP features (M10–14, booleans, marketplace, AI) stay on the roadmap but are explicitly out of v1.0.
- `PROJECT_STATE.md` **next step** should reference MVP gates until v1.0 acceptance.
- Supersedes nothing in `0017`; narrows delivery order only.