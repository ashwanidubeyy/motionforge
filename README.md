# MotionForge 3D

A **self-hosted**, browser-based 3D editor and runtime for building interactive scenes you own end to end: versioned JSON documents, local assets, and packages you can embed on any site—without relying on a third-party 3D platform.

| Product | Role |
| -------- | ----- |
| **MotionForge Studio** (`apps/studio`) | Visual editor: hierarchy, viewport, inspector, timeline, interactions preview, save/load, export |
| **MotionForge Runtime** (`packages/runtime`) | Standalone engine: builds Three.js scenes from documents, animations, interactions, physics, post-processing |
| **MotionForge React** (`packages/react`) | `MotionCanvas` / `MotionForgeScene` for embedding scenes in React apps |
| **MotionForge Exporter** (`packages/exporter`) | Bundles scenes into standalone web folders or zips (Studio UI + CLI) |

**Current status:** Milestones **1–5** are implemented in code (see `docs/ai/PROJECT_STATE.md`). **Release MVP v1.0** scope is in `docs/ai/decisions/0018-release-mvp-v1-scope.md` with gates below. **M4.8** and **M5.6** owner acceptance are still open. Milestones **6–14** detail lives in `docs/ai/decisions/0017-product-roadmap-milestones-6-14.md`; **M10–14** are **post-MVP**.

## Release MVP (v1.0)

**Goal:** Users can build **release-quality 3D scenes** in Studio—imported or edited meshes, PBR materials with textures, environment lighting, animation and interactions—and ship via **Export bundle**, CLI, or `@motionforge/react`. No cloud accounts, hosted publishing, marketplace, or AI required for v1.0.

**Strategy:** Finish MVP gates milestone by milestone; return later for non-MVP roadmap items (booleans, modifiers, M10–14, advanced timeline, cloth/fluid, etc.).

### MVP milestone checklist

| Gate | Milestone | MVP status |
| --- | --- | --- |
| [x] | **M1** Foundation | Complete |
| [x] | **M2** Professional editor | Complete |
| [x] | **M3** Animation | Complete |
| [ ] | **M4** Interactions, physics baseline, effects | Code done — **M4.8** owner acceptance |
| [ ] | **M5** Runtime, React, export | **M5.6** acceptance + Studio **GLB** workflow |
| [ ] | **M6** Modeling essentials | Object tools mostly done — geometry MVP subset below |
| [ ] | **M7** Lookdev essentials | Textures, opacity, HDRI, shadows, tone mapping |
| [~] | **M8** Animation & interaction polish | Ship current baseline; timeline/editor polish post-MVP |
| [~] | **M9** Physics & VFX | Optional for v1.0 — current bloom / gravity / burst enough |
| [ ] | **M10–M14** Cloud, publishing, marketplace, AI, enterprise | **Post-MVP** — add incrementally after first release |

### M6 MVP subset (geometry & objects)

Required for v1.0 (full M6 booleans/modifiers are **not** MVP):

- [x] Roadmap **§A** object creation (items 1, 3–10) and **§E** scene management (35–39)
- [~] **§B** 11 Edit mode, 12 vertex select, 15 move geometry (`0045`–`0047`)
- [x] **§B** 13 edge select, 14 face select (`0049`)
- [x] **§B** 16 extrude faces, 22 delete geometry (`0050`)
- [~] **§B** 23 mesh normals after edit (runtime recomputes on buffer; no explicit recalc UI)
- [ ] **§B** Studio **GLB** import/replace aligned with M5 model path (`0039`)

### M7 MVP subset (materials & lighting)

- [~] PBR fields in inspector (base, metal, roughness, emissive)
- [x] 5 opacity / transparency **(MVP)** (`0053`)
- [x] 7 normal maps — Studio assign **(MVP)** (`0052`; runtime/GLB from `0039`)
- [x] 13–14 texture upload and assignment in Studio **(MVP)** (`0052`)
- [x] 26–27 HDRI / environment in Studio **(MVP)** (`0053`)
- [x] 29 shadow controls **(MVP)** (`0053`)
- [x] 32 improved tone mapping default **(MVP)** (`0053`)

---

## Product roadmap (Milestones 1–14)

Legend: `[x]` **Done** · `[~]` **In progress** (partial foundation) · `[ ]` **Remaining** · **(MVP)** required for Release v1.0 (`decisions/0018`)

_Status reflects the repo as of the latest implementation docs (`docs/ai/implementations/`)._

### Milestone 1 – Foundation

**MVP gate:** [x] Required for v1.0 — complete

- [x] Monorepo, schema, viewport, primitives (sphere/cube/plane), selection, transforms, serialize/load, standalone runtime harness

### Milestone 2 – Professional editor

**MVP gate:** [x] Required for v1.0 — complete

- [x] Hierarchy, inspector, extended primitives (cylinder, torus), materials, lights, cameras, commands, undo/redo, autosave, toolbar creation

### Milestone 3 – Animation

**MVP gate:** [x] Required for v1.0 — complete

- [x] Clips, tracks, keyframes, timeline, playback, easing, Studio/runtime parity (`0033`, `0034`)

### Milestone 4 – Interactions, physics baseline, effects

**MVP gate:** [ ] Required for v1.0 — close **M4.8** owner acceptance

- [x] Schema v4, interaction registry, pointer/click/scroll triggers, Rapier physics fields, particle burst, bloom, interactions panel, preview mode (`0035`)
- [ ] **M4.8** owner browser acceptance checklist **(MVP)**

### Milestone 5 – Runtime, React, export

**MVP gate:** [ ] Required for v1.0 — **M5.6** + Studio GLB workflow **(MVP)**

- [x] `createMotionForgeApp`, `@motionforge/react`, `@motionforge/exporter`, standalone web zip, Studio export UI (`0036`, `0037`)
- [~] **GLB models** — runtime load + export + examples; Studio model authoring UI still thin (`0039`) **(MVP)**
- [ ] **M5.6** owner acceptance (standalone + React example in browser) **(MVP)**

### Milestone 6 – Advanced 3D creation & geometry (high priority)

**MVP gate:** [ ] Required for v1.0 — essentials only (not booleans/modifiers); see **M6 MVP subset** above

**Goal:** In-editor creation beyond basic primitives; lightweight modeling (not Blender/CAD).

**A. Object creation**

1. [x] Cube, sphere, cylinder, torus, plane, cone, capsule (`0041`)
2. [ ] Custom primitive creation
3. [x] Duplicate objects (`0041`)
4. [x] Object grouping and ungrouping (`0041` / M2 group + ungroup)
5. [x] Parent-child object relationships
6. [x] Object alignment and distribution (`0043`)
7. [x] Snap to grid (`0042`)
8. [x] Snap to other objects (`0044`)
9. [x] Pivot point controls (`0044`)
10. [x] Local and world transform modes (`0041`)

**B. Geometry editing**

11. [~] Edit Mode for mesh objects (`0045` + `0046` vertex select/move) **(MVP)**
12. [x] Vertex selection (`0045`) **(MVP)**
13. [x] Edge selection (`0049`)
14. [x] Face selection (`0049`)
15. [~] Move, rotate, and scale selected geometry (`0046` move vertices via arrows) **(MVP)**
16. [x] Extrude faces **(MVP)** (`0050`)
17. [ ] Inset faces
18. [ ] Bevel edges
19. [ ] Loop cuts
20. [ ] Subdivision surface modifier
21. [ ] Merge vertices
22. [x] Delete selected geometry **(MVP)** (`0050`)
23. [~] Mesh smoothing and normals **(MVP)** (buffer rebuild normals; smoothing not yet)

**C. Boolean operations**

24. [ ] Boolean Union
25. [ ] Boolean Difference
26. [ ] Boolean Intersection
27. [ ] Apply and undo Boolean operations
28. [ ] Support multiple Boolean operands

**D. Object modifiers**

29. [ ] Bevel modifier
30. [ ] Subdivision modifier
31. [ ] Mirror modifier
32. [ ] Solidify modifier
33. [ ] Array modifier
34. [ ] Modifier ordering and controls

**E. Scene management**

35. [x] Improved hierarchy (`0046` collections section)
36. [x] Object collections (`0046`)
37. [x] Multi-object selection (`0045` viewport Cmd/Ctrl+click)
38. [x] Lock and hide objects (`0042` lock; hide from M2)
39. [x] Object visibility controls
40. [~] Improved transform gizmos (`0051` vertex mesh gizmo)

### Milestone 7 – Professional materials, textures & lighting

**MVP gate:** [ ] Required for v1.0 — see **M7 MVP subset** above

**A. Materials**

1. [~] PBR material system
2. [x] Base color
3. [x] Metallic
4. [x] Roughness
5. [ ] Opacity and transparency **(MVP)**
6. [x] Emissive materials
7. [~] Normal maps (GLB/schema; Studio assign **remaining**) **(MVP)**
8. [ ] Bump maps
9. [ ] Displacement maps
10. [ ] Clearcoat
11. [ ] Transmission and glass materials
12. [ ] Material presets

**B. Texture management**

13. [ ] Upload image textures **(MVP)**
14. [ ] Drag-and-drop texture assignment **(MVP)**
15. [ ] Texture mapping
16. [ ] UV controls
17. [ ] Texture repeat and offset
18. [ ] Texture rotation
19. [ ] Texture preview
20. [ ] Shared material library

**C. Lighting**

21. [x] Directional lights
22. [x] Point lights
23. [x] Spotlights
24. [ ] Area lights
25. [x] Ambient lighting
26. [~] HDRI environment lighting (schema partial) **(MVP)**
27. [~] Environment maps (schema partial) **(MVP)**
28. [ ] Realistic reflections
29. [~] Shadow controls **(MVP)**
30. [ ] Shadow softness
31. [x] Light intensity and color controls

**D. Rendering**

32. [ ] Improved tone mapping **(MVP)**
33. [ ] Ambient occlusion
34. [x] Bloom
35. [ ] Depth of field
36. [ ] Color grading
37. [ ] Anti-aliasing
38. [ ] Performance and quality settings

### Milestone 8 – Advanced animation & interaction

**MVP gate:** [~] Baseline from M3–M4 ships in v1.0; remaining items post-MVP

**A. Timeline improvements**

1. [ ] Drag-and-drop keyframes
2. [x] Multiple animation tracks (clips)
3. [ ] Animation layers
4. [ ] Animation blending
5. [ ] Loop and repeat animations
6. [ ] Reverse playback
7. [x] Playback speed control
8. [ ] Animation markers
9. [ ] Timeline zoom
10. [ ] Timeline snapping
11. [ ] Copy and paste keyframes
12. [ ] Animation presets

**B. Advanced animation**

13. [x] Position animation
14. [x] Rotation animation
15. [x] Scale animation
16. [ ] Camera animation
17. [ ] Material animation
18. [ ] Light animation
19. [ ] Object visibility animation
20. [ ] Morph target animation
21. [ ] Animated model support
22. [ ] Path-based animation
23. [ ] Follow-path animation
24. [ ] Spring and damping animations

**C. Scroll-driven animation**

25. [x] Page scroll mapping
26. [ ] Element-based scroll mapping
27. [ ] Multiple scroll sources
28. [~] Scroll-based camera movement (example scenes)
29. [~] Scroll-based object transformation (example scenes)
30. [ ] Scroll-based material changes
31. [~] Scroll progress controls
32. [ ] Pinning and section-based animation support
33. [ ] Scroll snapping integration

**D. Interaction system**

34. [x] Mouse hover interactions (`pointerEnter` / `pointerLeave`)
35. [x] Mouse click interactions
36. [ ] Mouse movement interactions
37. [ ] Drag interactions
38. [~] Object selection interactions (editor select; gameplay select **remaining**)
39. [ ] Double-click interactions
40. [ ] Keyboard interactions
41. [ ] Touch interactions for mobile
42. [ ] Conditional interaction rules
43. [ ] Interaction sequences
44. [~] Trigger and action editor (panel + registry; full editor **remaining**)

**E. Camera system**

45. [x] Multiple cameras
46. [ ] Camera transitions
47. [~] Orbit camera (editor viewport)
48. [~] Perspective cameras — orthographic **remaining**
49. [ ] Camera constraints
50. [ ] Focus on selected object

### Milestone 9 – Physics, particles & advanced VFX

**MVP gate:** [~] Optional for v1.0 — no new blockers; polish later

**A. Physics**

1. [x] Gravity
2. [~] Collision detection
3. [~] Rigid body simulation
4. [~] Static and dynamic bodies
5. [ ] Collision shapes (authoring)
6. [ ] Mass and density
7. [ ] Friction
8. [ ] Restitution (bounciness)
9. [ ] Constraints and joints
10. [ ] Physics-based object interactions
11. [~] Physics preview in Studio

**B. Advanced effects**

12. [~] Particle systems
13. [ ] Particle emitters
14. [ ] Particle disintegration
15. [~] Particle explosions (burst)
16. [ ] Object trails
17. [ ] Smoke effects
18. [ ] Fire effects
19. [ ] Spark effects
20. [ ] Floating particles

**C. Advanced simulations**

21. [ ] Cloth simulation
22. [ ] Soft-body simulation
23. [ ] Simple fluid effects
24. [ ] Wind simulation
25. [ ] Collision-based animations

**D. Visual effects**

26. [ ] Motion blur
27. [~] Glow effects (bloom)
28. [ ] Distortion effects
29. [ ] Dissolve transitions
30. [ ] Procedural effects

### Milestone 10 – Cloud backend, accounts & projects

**MVP gate:** [ ] Post-MVP — after Release v1.0

**A. Authentication:** 1. [ ] Registration 2. [ ] Login/logout 3. [ ] Email verification 4. [ ] Forgot password 5. [ ] Google auth 6. [ ] Profile 7. [ ] Account settings 8. [ ] Session management  

**B. Project management:** 9. [ ] Create 10. [ ] Rename 11. [ ] Duplicate 12. [ ] Delete 13. [ ] Cloud scene storage 14. [ ] Automatic cloud saving 15. [ ] Thumbnails 16. [ ] Search 17. [ ] Categories 18. [ ] Recent projects  

**C. Version management:** 19. [ ] Version history 20. [ ] Restore 21. [ ] Named versions 22. [ ] Update tracking  

**D. Asset management:** 23. [ ] Cloud GLB 24. [ ] Texture storage 25. [ ] Asset library 26. [ ] Reuse across projects 27. [ ] Upload/download 28. [ ] Optimization ([~] local manifest + export bundling only today)  

**E. User dashboard:** 29. [ ] My Projects 30. [ ] Recent 31. [ ] My Assets 32. [ ] My Templates 33. [ ] My Purchases 34. [ ] Published Scenes 35. [ ] Account/billing  

### Milestone 11 – Cloud publishing & embedding

**MVP gate:** [ ] Post-MVP — self-hosted export covers v1.0 (`0036`)

**A. Publishing:** 1–7 [ ] · **B. Embedding:** 8. [ ] Iframe 9. [ ] JS SDK 10. [x] React component (`@motionforge/react`) 11. [ ] Next.js kit 12. [~] Responsive embedding 13. [ ] Fullscreen 14. [~] Custom dimensions 15. [ ] Loading/fallback 16. [ ] Embed configs · **C. Hosting:** 17–23 [ ] · **D. Analytics:** 24–28 [ ] · [x] Self-hosted export zip (`0036`)

### Milestone 12 – Template marketplace

**MVP gate:** [ ] Post-MVP

**A. Website** 1–12 [ ] · **B. Purchasing** 13–20 [ ] · **C. Import to Studio** 21–30 [ ] · **D. Creator system** 31–40 [ ] · **E. Categories** — table in `decisions/0017`

### Milestone 13 – AI creation assistant

**MVP gate:** [ ] Post-MVP

1. [ ] Text-to-scene 2. [ ] AI object creation 3. [ ] Text-to-3D 4. [ ] Material suggestions 5. [ ] Lighting suggestions 6. [ ] Camera positioning 7. [ ] Animation generation 8. [ ] Scroll animation generation 9. [ ] Interaction generation 10. [ ] Scene optimization 11. [ ] Asset recommendations 12. [ ] Template recommendations 13. [ ] NL scene editing 14. [ ] Error detection  

### Milestone 14 – Team collaboration & enterprise

**MVP gate:** [ ] Post-MVP

1. [ ] Team workspaces 2. [ ] Invites 3. [ ] Viewer/editor roles 4. [ ] Project sharing 5. [ ] Real-time collaboration 6. [ ] Comments 7. [ ] Client preview links 8. [ ] Shared team assets 9. [ ] Version comparison 10. [ ] Activity logs 11. [ ] Organization management 12. [ ] Subscriptions 13. [ ] Enterprise SSO 14. [ ] Docker self-host 15. [ ] Security/audit logs  

---

## Prerequisites

- **Node.js** `>= 26.14.0` (see root `package.json` `engines`)
- **pnpm** `10.30.3` (Corepack: `corepack enable && corepack prepare pnpm@10.30.3 --activate`)
- A browser with **WebGL 2**

---

## Quick start

From the repository root:

```bash
pnpm install
pnpm --filter @motionforge/studio dev
```

Open **http://localhost:5173** — MotionForge Studio.

Studio’s dev server must be started with the `studio` package script (it wires the export middleware and TypeScript resolve hook). Do not run plain `vite` from `apps/studio` unless you replicate that setup.

---

## What’s in this repository

### Apps

| Path | Package | Description |
| ---- | ------- | ----------- |
| `apps/studio` | `@motionforge/studio` | Main editor (Vite + React + R3F) |

### Packages

| Path | Package | Description |
| ---- | ------- | ----------- |
| `packages/schema` | `@motionforge/schema` | Zod schemas, fixtures, validation types |
| `packages/core` | `@motionforge/core` | Serialize/deserialize, migrations, document edits |
| `packages/editor` | `@motionforge/editor` | Command pattern, undo/redo, history |
| `packages/animation` | `@motionforge/animation` | Clip sampling, easing, timeline math |
| `packages/runtime` | `@motionforge/runtime` | Scene build, `createMotionForgeApp`, interactions, physics |
| `packages/react` | `@motionforge/react` | React bindings (`MotionCanvas`, loaders) |
| `packages/exporter` | `@motionforge/exporter` | Standalone web export, CLI, browser zip helper |

### Examples and fixtures

| Path | Purpose |
| ---- | ------- |
| `examples/react-minimal` | Minimal React app using `MotionCanvas` |
| `examples/interactive-hero/scene.v4.json` | Schema v4 scene (interactions) |
| `examples/kestrel-pod/scene.v4.json` | Schema v4 product showcase (scroll + click) |
| `examples/duck-model/scene.v4.json` | Schema v4 **GLB model** (`examples/Duck.glb`, Khronos sample) |
| `examples/animation-showcase/cube-bounce.v3.json` | Animation sample |
| `examples/product-showcase/` | Older schema fixtures for migration tests |

### Docs for contributors

- `docs/ai/PROJECT_STATE.md` — milestone, next step, index
- `docs/ai/MASTER_PROMPT.md` — full product and architecture spec
- `docs/ai/DEPENDENCIES.md` — pinned versions
- `docs/ai/implementations/` — what was built, with verification notes

---

## What you can do today

### In MotionForge Studio

- **Scene file:** **Download JSON**, **Open JSON**, **New scene** (toolbar)
- **Hierarchy:** lights, cameras, objects; grouping selection
- **Viewport:** select objects; **Move / Rotate / Scale** gizmos
- **Create:** primitives (sphere, cube, plane, cylinder, torus), point/spot lights
- **Inspector:** scene background, physics (gravity, enable), bloom, transforms, materials, lights, cameras
- **Animation:** clips, keyframes, play/pause/stop (timeline)
- **Interactions:** add rules; **Interaction preview** mode in the viewport
- **Autosave** to browser storage (local); undo/redo via command history
- **Export bundle:** builds a **standalone web zip** via dev middleware (`POST /motionforge/export`) — use **Export bundle**, then unzip and serve (see below)

### Outside Studio

- **Embed** a scene in React with `@motionforge/react`
- **Export** from the command line to a folder (no Studio)
- **Run** the runtime harness to load JSON in a bare Three.js page
- **Run** unit tests across packages

Not in **Release MVP v1.0** yet: HDRI authoring in Studio, opacity controls, cloud accounts, hosted publishing, marketplace, AI assistant. See **Release MVP (v1.0)** and **Product roadmap** above.

---

## Common commands

Run from the **repo root** unless noted.

### Whole monorepo

```bash
pnpm typecheck          # turbo: all packages that define typecheck
pnpm lint               # turbo: lint across packages
pnpm test               # turbo: unit tests
pnpm test:e2e           # Playwright (tests/e2e)
```

### MotionForge Studio

```bash
pnpm --filter @motionforge/studio dev       # http://localhost:5173
pnpm --filter @motionforge/studio build
pnpm --filter @motionforge/studio preview   # preview production build (+ export route)
pnpm --filter @motionforge/studio test
pnpm --filter @motionforge/studio typecheck
pnpm --filter @motionforge/studio lint
```

### React example

```bash
pnpm --filter @motionforge/example-react-minimal dev
```

Default Vite port is shown in the terminal (often **5173**; use another port if Studio is already running).

### Exporter (CLI)

From repo root:

```bash
pnpm --filter @motionforge/exporter export -- \
  --scene examples/interactive-hero/scene.v4.json \
  --out ./out/standalone-test
```

Optional: build the bundled runtime bootstrap used in exports:

```bash
pnpm --filter @motionforge/exporter build:standalone
```

Without `build:standalone`, export still works but may fall back to copying source for the bootstrap chunk (fine for local testing).

### Runtime harness

```bash
pnpm --filter @motionforge/runtime harness:dev
```

Use the harness to load scene JSON without React or Studio.

### Per-package tests (examples)

```bash
pnpm --filter @motionforge/runtime test
pnpm --filter @motionforge/react test
pnpm --filter @motionforge/exporter test
pnpm --filter @motionforge/core test
```

---

## Workflows

### 1. Author a scene in Studio

1. `pnpm --filter @motionforge/studio dev`
2. Add objects, tune materials/lights, animate, configure interactions.
3. **Download JSON** to save a `.json` file, or rely on local autosave in the browser.

### 2. Export a standalone website (zip)

**From Studio (dev only):**

1. Start Studio with `pnpm --filter @motionforge/studio dev`.
2. Click **Export bundle**.
3. Unzip the download, then serve the folder:

   ```bash
   npx serve ./path-to-unzipped-folder
   ```

4. Open the URL served — the scene runs **without** Studio.

**From CLI:**

```bash
pnpm --filter @motionforge/exporter export -- \
  --scene path/to/scene.v4.json \
  --out ./my-export
cd my-export && npx serve .
```

### 3. Embed in your React app

Install workspace packages in this monorepo via `workspace:*`, or publish/copy packages when you integrate externally.

```tsx
import { MotionCanvas } from "@motionforge/react";

export function Hero() {
  return (
    <MotionCanvas
      scene={JSON.stringify(yourSceneDocument)}
      responsive
    />
  );
}
```

See `examples/react-minimal` for a runnable setup (Vite aliases point at package sources).

### 4. Scene document rules (short)

- **Source of truth** is the JSON **scene document**, not React or Three.js state in memory.
- Documents are **versioned** (`schemaVersion`); older files are **migrated** on load.
- **Assets** are referenced by URI/manifest paths—not huge base64 blobs in JSON.
- **Edits in Studio** go through the **command** system (undo/redo).

---

## Architecture (summary)

```
schema → core → runtime → react
              ↘ editor → studio (apps/studio)
core + runtime → exporter
```

- `schema` has no React or Three.js.
- `runtime` does not import Studio.
- No circular dependencies between packages.

Details: `docs/ai/MASTER_PROMPT.md` and `.cursor/rules/10-architecture.mdc`.

---

## Technology stack

TypeScript (strict), pnpm workspaces, Turborepo, Vite, React, Tailwind (Studio), Zustand, Three.js, React Three Fiber, Drei, Rapier (`@dimforge/rapier3d-compat`), Zod, Vitest, Playwright.

Exact versions: `docs/ai/DEPENDENCIES.md` and each `package.json`.

---

## Troubleshooting

| Issue | What to try |
| ----- | ------------ |
| **Export bundle → 404 Not Found** | Restart Studio with `pnpm --filter @motionforge/studio dev` (old `vite` processes won’t have export middleware). |
| **Port 5173 in use** | Stop the other dev server or let Vite fail and use the port it suggests. |
| **Exporter CLI “scene not found”** | Use a path relative to repo root (`examples/...`) or an absolute path; see CLI error for cwd hints. |
| **Turbo typecheck fails on core/schema cycle** | Known monorepo limitation; per-package `pnpm --filter <pkg> typecheck` is the supported check. |

Open issues: `docs/ai/KNOWN_ISSUES.md`.

---

## Contributing and AI-assisted development

This project uses a **docs-as-memory** workflow for Cursor and contributors:

1. Read `docs/ai/PROJECT_STATE.md` before starting work.
2. One focused task; run typecheck, lint, and tests; record results in a new `docs/ai/implementations/NNNN-*.md`.
3. Update `PROJECT_STATE.md` and `CHANGELOG.md` with the change.

See `.cursor/rules/00-memory-protocol.mdc`.

---

## License

Choose and record a project license before public release. Third-party dependency licenses are listed in `docs/ai/DEPENDENCIES.md`. Do not copy proprietary assets or code from other 3D products.

---

## Glossary

- **Scene document** — Versioned JSON describing cameras, objects, animations, interactions, physics, etc.
- **Studio** — Browser editor.
- **Runtime** — Engine that plays a scene document.
- **Command** — Undoable edit operation in the editor.
- **Export bundle** — Zip/folder with `scene.json`, bootstrap JS, wasm, and static shell for static hosting.

---

_When the codebase and this README disagree, update the README in the same change as the code._