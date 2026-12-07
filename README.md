# MotionForge 3D

A self-hosted, browser-based 3D creation and interactive animation platform, made of two tightly integrated products that share one scene document format:

- **MotionForge Studio**: a visual editor for building, animating, and configuring interactive 3D scenes.
- **MotionForge Runtime**: an independent rendering engine that plays exported scenes on any website, with no dependency on Studio or any third-party 3D platform.

> **Status:** Milestone 1 implemented, awaiting owner verification. The single source of truth for current progress is `docs/ai/PROJECT_STATE.md` and `docs/ai/implementations/0013-milestone-1-verification.md`.

---

## Table of contents

1. [Why this project exists](#1-why-this-project-exists)
2. [What we are building](#2-what-we-are-building)
3. [What we are NOT building (yet)](#3-what-we-are-not-building-yet)
4. [Core principles](#4-core-principles)
5. [Architecture](#5-architecture)
6. [The scene document](#6-the-scene-document)
7. [Technology stack](#7-technology-stack)
8. [Repository structure](#8-repository-structure)
9. [Milestones and acceptance criteria](#9-milestones-and-acceptance-criteria)
10. [Before you start: pre-flight checklist](#10-before-you-start-pre-flight-checklist)
11. [Dependency and version policy](#11-dependency-and-version-policy)
12. [Performance rules and targets](#12-performance-rules-and-targets)
13. [Security rules](#13-security-rules)
14. [Testing strategy](#14-testing-strategy)
15. [Working with Cursor: the memory system](#15-working-with-cursor-the-memory-system)
16. [Definition of done](#16-definition-of-done)
17. [Risks and how we handle them](#17-risks-and-how-we-handle-them)
18. [Realistic timeline and cost](#18-realistic-timeline-and-cost)
19. [Licensing and legal](#19-licensing-and-legal)
20. [Glossary](#20-glossary)

---

## 1. Why this project exists

Tools like Spline make it easy to design interactive 3D for the web, but they come with trade-offs:

- Scenes are tied to a third-party platform and its runtime.
- Costs, limits, and availability are controlled by someone else.
- Customization of the runtime, effects, and export pipeline is limited.

MotionForge exists to provide an **owned, self-hostable alternative**:

- Your scenes are plain, versioned JSON plus asset files that you control.
- The runtime is a small, independent package you can ship on any site.
- The editor can evolve with your needs, including custom effects and interactions.
- AI features are optional and never a requirement to use the product.

---

## 2. What we are building

### 2.1 MotionForge Studio (editor)

A professional dark-themed editor where the **3D viewport is the primary workspace**.

Layout:

| Area         | Purpose                                                     |
| ------------ | ----------------------------------------------------------- |
| Top bar      | Menu, project name, save state, undo, redo, preview, export |
| Left panel   | Scene hierarchy and asset browser                           |
| Center       | 3D viewport                                                 |
| Right panel  | Contextual properties inspector                             |
| Bottom       | Animation timeline                                          |
| Extra panels | Interactions, materials, lighting, physics, AI assistant    |

Planned capabilities (built progressively, see milestones): object creation and deletion, grouping, transforms and gizmos, primitives, GLB/GLTF import, materials and textures, lights, cameras, environment, timeline and keyframes, easing, interactions, scroll and pointer animations, physics, particles, post-processing, autosave, undo/redo, versioning, preview, and export.

### 2.2 MotionForge Runtime

A standalone package that:

- Parses and validates scene documents.
- Builds Three.js scenes from them.
- Runs animations, interactions, physics, and effects.
- Handles responsive layouts, resource disposal, errors, and WebGL context loss.
- Never imports anything from Studio.

React integration (target API):

```tsx
import { MotionCanvas } from "@motionforge/react";
import scene from "./scene.json";

export default function Experience() {
  return <MotionCanvas scene={scene} responsive />;
}
```

The real public API must be implemented, typed, and documented before it is advertised.

### 2.3 MotionForge Library (later)

Reusable, configurable effects built on shared underlying systems (not one-off components):

- **Cursor:** magnetic, liquid, spotlight, distortion, pointer-following, hover reveal
- **3D objects:** floating, product rotation and flip, drag rotation, momentum, click explosion
- **Scroll:** flythrough, genie, camera movement, parallax, reveal, horizontal scroll
- **Particles:** explosion, disintegration, trails, text, morphing
- **Transitions:** clip-path, morphing, 3D cards, image distortion, camera
- **Carousels:** cylinder, circular, 3D card
- **Backgrounds:** hyperspace tunnel, liquid, waves, smoke, stars, procedural environments

Every effect needs configurable properties, defaults, TypeScript types, docs, an example, and performance notes.

### 2.4 MotionForge AI (optional, last)

Prompt-to-scene, prompt-to-animation, material and interaction generation, scene modification and explanation, error diagnosis, and optimization suggestions.

Rules: AI is optional, outputs **schema-validated documents only**, and **never executes generated code**.

---

## 3. What we are NOT building (yet)

To protect focus, these are explicitly out of scope until the editor and runtime work well:

- Backend, authentication, database, publishing (Milestone 6).
- Effects library and templates (Milestone 7).
- AI features (Milestone 7).
- WebGPU rendering (architecture stays extensible, but WebGL 2 is the target).
- Real-time multi-user collaboration.
- A marketplace, billing, or team management.
- Copying any proprietary code or assets from Spline or other products.

If a task does not serve the current milestone, it goes in the backlog, not in the code.

---

## 4. Core principles

1. **Schema first.** The scene document is the source of truth, not React state and not Three.js objects.
2. **Independent runtime.** Exported scenes must run without Studio.
3. **Command pattern for all edits.** Every change is a command with undo and redo. Drags are grouped into one transaction.
4. **No per-frame React state.** Animation and dragging update Three.js directly; React state is committed on release.
5. **No arbitrary code execution.** Scene documents and AI output can only use a validated registry of events and actions.
6. **Verify, don't assume.** A feature is done only when it has been run, tested, and recorded.
7. **No fakes.** No placeholder buttons, mock saves, or non-functional exports presented as complete.
8. **Small steps.** One milestone subtask at a time, never the whole app in one operation.
9. **Measure performance.** Do not claim optimization without profiling.
10. **Documentation is part of the work.** Docs are updated with every task.

---

## 5. Architecture

### 5.1 Dependency direction

```
SCHEMA
  -> CORE
      -> RUNTIME
          -> REACT

SCHEMA + CORE      -> EDITOR
RUNTIME + SCHEMA   -> EXPORTER
EDITOR + RUNTIME + CORE + API -> STUDIO
```

### 5.2 Dependency rules (enforced in review)

1. `schema` must not depend on React or Three.js.
2. `core` must not depend on editor UI.
3. `runtime` must not depend on Studio.
4. `react` bindings wrap `runtime` only.
5. The editor uses the shared schema and command system.
6. The exporter works without Studio.
7. AI writes schema documents, never Three.js objects.
8. No circular package dependencies.
9. No business logic in presentational UI components.
10. No giant monolithic components.

### 5.3 Editor state

Separate Zustand stores: `EditorStore`, `SceneStore`, `SelectionStore`, `HistoryStore`, `ViewportStore`, `TimelineStore`, `InteractionStore`, `AssetStore`, `ProjectStore`.

The viewport is a **rendering of the scene document**. Editing flows: user action -> command -> scene document -> viewport update.

### 5.4 Runtime modules

`RendererManager`, `SceneManager`, `ObjectFactory`, `GeometryFactory`, `MaterialFactory`, `CameraManager`, `LightingManager`, `EnvironmentManager`, `AnimationEngine`, `InteractionEngine`, `PhysicsManager`, `EffectsManager`, `ResponsiveManager`, `ResourceManager`.

### 5.5 Animation engine

- Framework-independent data model.
- Number, vector, color, and rotation interpolation; keyframe tracks; easing; delay, duration, loop, reverse, repeat, speed, pause, resume, seek, events, blending.
- Supports time-driven playback and externally driven progress (scroll, pointer, click).
- One centralized clock. No redundant animation loops.
- Studio timeline and exported runtime must interpret the same data identically.

### 5.6 Interaction engine

Triggers: pointer enter/leave, click, double click, pointer down/up, drag, scroll progress, scene load, animation complete, physics collision, touch.

Actions: play, pause, reverse, toggle animation; change property or material; move object; trigger particles; change camera; show or hide object.

All triggers and actions come from a validated registry.

---

## 6. The scene document

A versioned JSON format shared by Studio, Runtime, Exporter, and AI.

It should eventually describe: metadata, schema version, scene settings, cameras, object hierarchy, transforms, geometry, materials, textures, lights, environment maps, animation tracks, keyframes, easing, interactions, physics, shader configuration, responsive settings, asset references, and custom metadata.

Rules:

- Objects have **stable IDs**.
- **No base64-embedded models or textures.** Use asset references and an asset manifest.
- Every document carries a **schema version**, and a **migration manager** upgrades older documents.
- Required components: `SceneSchema` (Zod), `SceneValidator`, `SceneSerializer`, `SceneDeserializer`, `SceneMigrationManager`, `SceneFactory`.
- Treat the format as a public contract: breaking changes require a version bump and a migration.

---

## 7. Technology stack

| Area             | Choice                                                              |
| ---------------- | ------------------------------------------------------------------- |
| Language         | TypeScript (strict mode) throughout                                 |
| Monorepo         | pnpm workspaces + Turborepo                                         |
| Frontend         | React, Vite, Tailwind CSS, shadcn/ui, Zustand, React Router         |
| 3D               | Three.js, React Three Fiber, Drei, Rapier                           |
| Animation        | Custom MotionForge timeline engine; GSAP optional as a helper       |
| Effects          | React Three Postprocessing, GLSL shaders                            |
| Validation       | Zod                                                                 |
| Backend (later)  | Node.js, Fastify, REST, PostgreSQL, Prisma or Drizzle               |
| Storage (later)  | S3-compatible storage, MinIO for local dev                          |
| Testing          | Vitest, React Testing Library, Playwright                           |
| Infrastructure   | Docker, GitHub Actions, per-environment config, logging, monitoring |
| Rendering target | WebGL 2 (WebGPU kept possible, not implemented initially)           |

Exact versions are chosen and pinned at setup time and recorded in `docs/ai/DEPENDENCIES.md`. No alpha or beta releases for core dependencies without a written justification in `DECISIONS.md`.

---

## 8. Repository structure

Create **only the modules the current milestone needs**. Do not create empty folders for future features.

```
motionforge/
  apps/
    studio/          dashboard/      docs/       playground/     api/
  packages/
    schema/   core/   runtime/   react/   editor/   ui/
    animation/   effects/   assets/   exporter/   ai/
    templates/   storage/   api-client/   config/   types/
  services/
    asset-processor/   worker/
  examples/
    product-showcase/  interactive-hero/  particle-explosion/
    liquid-cursor/  scroll-flythrough/  cylinder-carousel/
  infrastructure/
    docker/  database/  storage/  deployment/  monitoring/
  tests/
    unit/  integration/  e2e/  visual/  performance/
  scripts/
  .github/
  .cursor/rules/
  docs/ai/
```

**Milestone 1 starts with only:** `packages/schema`, `packages/core`, `packages/runtime`, `apps/studio`, plus config and docs.

Project documents to maintain: `README.md`, `ARCHITECTURE.md`, `DEVELOPMENT_ROADMAP.md`, `DECISIONS.md`, `CHANGELOG.md`.

---

## 9. Milestones and acceptance criteria

Work in order. **Never skip a milestone, and never start the next one until the current one is verified.**

### Milestone 1: Foundation

Monorepo, TypeScript, Vite + React Studio, schema package, core package, Three.js + R3F viewport, perspective camera, basic lights, grid and axes, create sphere/cube/plane, selection, transform controls, scene JSON schema, serialize/deserialize, standalone runtime test.

**Accepted when:**

- [ ] App starts and the viewport renders.
- [ ] Sphere, cube, and plane can be created.
- [ ] Objects can be selected and transformed.
- [ ] Scene serializes to JSON and loads back identically.
- [ ] The independent Runtime renders the serialized scene.
- [ ] TypeScript and lint pass; schema and serialization tests pass.

### Milestone 2: Professional editor

Hierarchy, inspector, geometry, materials, lights, cameras, command system, undo/redo.

**Accepted when:** all edits go through commands; undo/redo works including grouped drags; one drag equals one undo entry.

### Milestone 3: Animation

Data model, timeline UI, keyframes, playback, easing, preview.

**Accepted when:** timeline playback in Studio matches runtime playback for the same document.

### Milestone 4: Interactions and effects

Interaction engine, pointer/click/scroll animations, physics, particles, shaders.

**Accepted when:** all interactions come from the validated registry; no arbitrary code runs.

### Milestone 5: Runtime and export

Independent runtime, React package, asset bundling, React export, standalone web export.

**Accepted when:** an exported scene opens and runs with Studio not present.

### Milestone 6: Backend

Auth, PostgreSQL, projects, scenes, versions, asset storage, publishing.

### Milestone 7: Library, templates, docs, AI

Reusable effects, templates, documentation, optional AI integration.

### Milestone 8: Production hardening

Performance, compatibility, security, accessibility, deployment, production testing.

---

## 10. Before you start: pre-flight checklist

### 10.1 Machine and tools

- [ ] Node.js LTS installed (note the exact version in `DEPENDENCIES.md`).
- [ ] pnpm installed (use Corepack or a pinned version).
- [ ] Git installed and configured with name and email.
- [ ] A code editor with ESLint and Prettier support (Cursor).
- [ ] A browser with WebGL 2 support and DevTools you know how to use.
- [ ] A GPU or integrated graphics that runs WebGL 2 well (test at `https://get.webgl.org/webgl2/`).
- [ ] Docker installed (needed from Milestone 6, optional before).

### 10.2 Accounts and repo

- [ ] GitHub repository created (private to start).
- [ ] Repository cloned; `main` branch protected if working with others.
- [ ] Branch strategy decided (suggested: `main` + short-lived feature branches per subtask).
- [ ] Cursor plan chosen and usage dashboard bookmarked.

### 10.3 Knowledge check (be honest with yourself)

- [ ] Comfortable reading TypeScript and React.
- [ ] Basic Three.js concepts understood (scene, camera, renderer, mesh, material, disposal).
- [ ] Understand why React state must not change every frame.
- [ ] Able to run typecheck, lint, and tests from the terminal and read the output.
- [ ] Able to debug a failing build without asking AI to guess.

If any item is unchecked, plan time to learn it. AI-generated code needs a human who can review it.

### 10.4 Planning

- [ ] Master prompt saved at `docs/ai/MASTER_PROMPT.md`.
- [ ] Memory system and Cursor rules created (see section 15).
- [ ] Milestone 1 plan reviewed by you before any code is written.
- [ ] Weekly time commitment decided (see section 18).
- [ ] Scope for the first release written down (suggested: Studio + Runtime + JSON/React export).

### 10.5 Before each coding session

- [ ] Pull latest changes.
- [ ] Read `docs/ai/PROJECT_STATE.md` and the latest session file.
- [ ] Run install, typecheck, and tests to confirm the repo is healthy.
- [ ] Pick **one** narrow task.

### 10.6 Before each commit

- [ ] Typecheck passes.
- [ ] Lint passes.
- [ ] Relevant tests pass.
- [ ] You ran the feature yourself in the browser.
- [ ] Docs updated (implementation file, `PROJECT_STATE.md`, `CHANGELOG.md`).
- [ ] No leftover `any`, dead code, console noise, or fake features.

---

## 11. Dependency and version policy

3D libraries move fast and break often. Protect the project:

1. **Pin exact versions.** No `^`, `~`, or `latest` for core packages. Commit the lockfile.
2. **Upgrade the 3D stack together** (Three.js, R3F, Drei, postprocessing, Rapier) on a separate branch, with the full test suite, then merge.
3. **Schedule upgrades**, do not react to every release. Staying on a working set for months is fine.
4. **Check before adding any dependency:** maintenance status, compatibility with the current stack, bundle impact, license.
5. **Record every dependency** (name, exact version, reason, license) in `docs/ai/DEPENDENCIES.md`.
6. **Isolate library calls.** Raw Three.js usage lives inside `runtime`, not scattered through UI code, so an upgrade touches one package.
7. **Prefer fewer dependencies.** Each one is future maintenance.
8. If something is unavailable or incompatible, propose an alternative instead of hacking around it.

---

## 12. Performance rules and targets

Rules:

1. Never update React state per animation frame.
2. Avoid unnecessary rerenders.
3. Dispose geometries, materials, textures, render targets, and post-processing resources.
4. Clean up all event listeners.
5. Support lazy loading and model-loading progress.
6. Support instancing and level of detail where appropriate.
7. Use demand rendering for idle scenes.
8. Cap pixel ratio on high-density screens.
9. Support asset compression.
10. Prevent duplicate texture and environment loads.
11. Handle WebGL context loss gracefully.
12. Provide dev-time diagnostics (FPS, draw calls, memory).

Targets (initial goals to be **measured and revised**, not claims):

- Studio viewport stays interactive with a few hundred simple objects.
- Exported runtime reaches a smooth frame rate on a mid-range laptop and a recent phone for typical scenes.
- Memory returns to baseline after loading and unloading a scene.

Record real measurements in `tests/performance` results and in the relevant implementation docs.

---

## 13. Security rules

- Never execute arbitrary JavaScript from scene documents, templates, or AI output.
- Validate all external data (imported scenes, uploads, API input) with Zod.
- Only permitted event and action types from the registry may run.
- Limit upload size and validate file types for assets.
- Keep secrets in environment variables, never in the repo.
- Use environment-specific configuration.
- For the backend (Milestone 6): hash passwords properly, use secure sessions or tokens, rate-limit sensitive endpoints, and keep dependencies updated.

---

## 14. Testing strategy

**Unit:** schema validation, serialization, deserialization, migrations, interpolation, easing, commands, undo/redo, event validation, asset manifest generation.

**Integration:** scene loading into runtime, object creation, material application, animation execution, interaction execution, export, asset load and disposal.

**End-to-end (Playwright):** open Studio, create project, add object, change transform, change material, save, reload, preview animation, export, open exported scene independently.

**Performance:** large object counts, many textures, imported models, long-running animations, scene switching, memory cleanup, mobile viewport.

Add tests alongside the feature, not at the end. A milestone is not complete until its tests pass.

---

## 15. Working with Cursor: the memory system

The repository is the **only** project memory. Chat history and local Cursor memory are not trusted, so work moves cleanly between computers.

Key files:

| File                                   | Purpose                                          |
| -------------------------------------- | ------------------------------------------------ |
| `.cursor/rules/00-memory-protocol.mdc` | Forces read-first, write-after behavior          |
| `.cursor/rules/10-architecture.mdc`    | Architecture and dependency rules                |
| `.cursor/rules/20-standards.mdc`       | Coding and verification standards                |
| `AGENTS.md`                            | Short pointer to the memory system               |
| `docs/ai/PROJECT_STATE.md`             | Entry point: milestone, status, next step, index |
| `docs/ai/implementations/NNNN-*.md`    | One file per completed feature                   |
| `docs/ai/decisions/NNNN-*.md`          | One file per architecture decision               |
| `docs/ai/sessions/YYYY-MM-DD-sNN.md`   | One handoff note per session                     |
| `docs/ai/KNOWN_ISSUES.md`              | Open bugs and gotchas                            |
| `docs/ai/DEPENDENCIES.md`              | Pinned versions and compatibility notes          |

Workflow per task:

1. Cursor reads `PROJECT_STATE.md` and the latest session note, then states the plan and waits for approval.
2. Implement one subtask.
3. Run typecheck, lint, tests; record real results.
4. Create the implementation doc and update `PROJECT_STATE.md`, `CHANGELOG.md`.
5. At session end, write the session handoff note.
6. **Commit and push code and docs together.**

On a new computer: clone, install, then ask Cursor to follow the memory protocol and verify that the repo state matches the docs before coding.

---

## 16. Definition of done

A task or milestone is done only when **all** of these are true:

- [ ] The feature works when you run it yourself.
- [ ] Acceptance criteria for the task or milestone are met.
- [ ] TypeScript strict checks pass.
- [ ] Lint passes.
- [ ] Relevant tests exist and pass.
- [ ] Resources are disposed and listeners cleaned up.
- [ ] No fake or placeholder functionality remains.
- [ ] Public APIs are typed and documented.
- [ ] Implementation doc, `PROJECT_STATE.md`, and `CHANGELOG.md` are updated.
- [ ] Anything incomplete is listed explicitly, not hidden.

---

## 17. Risks and how we handle them

| Risk                                                 | Impact               | Mitigation                                                                             |
| ---------------------------------------------------- | -------------------- | -------------------------------------------------------------------------------------- |
| Scope is too large for one person                    | Project stalls       | Strict milestones; ship Studio + Runtime + export first; defer backend, library, AI    |
| Three.js ecosystem version conflicts                 | Broken builds        | Pin versions; upgrade the 3D stack together on a branch; isolate Three.js in `runtime` |
| AI loses context in long sessions                    | Architecture drift   | Memory system; narrow tasks; short fresh chats                                         |
| AI writes plausible but wrong code                   | Hidden bugs          | Run everything; tests; code review; record real results                                |
| Gizmo + undo + schema sync is tricky                 | Flaky editing        | Direct Three.js updates during drag; one command on release; test early                |
| Memory leaks from undisposed GPU resources           | Crashes, slow scenes | `ResourceManager`; disposal tests; memory profiling                                    |
| Timeline behavior differs between Studio and runtime | Broken exports       | One shared animation engine and data model; cross-check tests                          |
| Schema changes break saved scenes                    | Data loss            | Versioned schema; migration manager; migration tests                                   |
| Cursor usage limits reached                          | Work interrupted     | Use Auto for routine edits; strong models for hard problems; monitor dashboard         |
| Burnout or irregular schedule                        | Lost momentum        | Steady daily hours; small verified wins; keep docs current so you can resume           |
| Mobile and low-end GPU performance                   | Poor user experience | Pixel ratio caps; demand rendering; test on real devices                               |

---

## 18. Realistic timeline and cost

Rough guide for **one person using AI tools** (assumes you can read and debug the code):

| Daily time   | Studio + Runtime + JSON export (M1, M2, basic M5) | Full vision (M1 to M8) |
| ------------ | ------------------------------------------------- | ---------------------- |
| 2 hours      | ~4 to 5 months                                    | 2 years or more        |
| 4 to 6 hours | ~2 to 3 months                                    | ~8 to 12 months        |
| 8+ hours     | ~1 to 1.5 months                                  | ~6 to 9 months         |

Working very long days does not scale linearly. Debugging and verification are sequential, so steady 4 to 6 hour days usually beat bursts.

Cost (verify current Cursor pricing on their site):

- Milestone 1 can usually be done on the Pro plan.
- Heavier milestones may need extra usage or a higher tier.
- Budget a monthly range and check the usage dashboard weekly.

Recommended first target: **Studio + Runtime + JSON export working.** Decide about the backend, effects library, and AI only after that is solid.

---

## 19. Licensing and legal

- Do not copy proprietary code, assets, or branding from Spline or any other product.
- Implement original functionality using properly licensed open-source dependencies.
- Check every dependency's license before adding it, and record it in `DEPENDENCIES.md`.
- Check licenses of any 3D models, textures, HDRIs, fonts, and sample assets you bundle.
- Choose a license for MotionForge itself before publishing the repository.

---

## 20. Glossary

- **Scene document:** the versioned JSON file describing everything in a scene.
- **Schema:** the formal definition (Zod) of what a valid scene document looks like.
- **Studio:** the visual editor application.
- **Runtime:** the standalone engine that renders scene documents.
- **Command:** an editing operation that can be executed, undone, and redone.
- **Transaction:** a group of small changes (like a drag) saved as one undo step.
- **Asset manifest:** the list of external files (models, textures) a scene needs.
- **Migration:** a function that upgrades an older scene document to a newer schema version.
- **Demand rendering:** drawing frames only when something changes.
- **Disposal:** releasing GPU resources (geometries, materials, textures) when no longer needed.
- **Registry:** the validated list of allowed events and actions.

---

_Keep this README accurate. When reality and this document disagree, fix the document in the same commit._
