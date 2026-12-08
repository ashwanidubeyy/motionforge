# 0015 – Milestone 4 plan

Date: 2026-12-08
Status: **proposed** (planning only; no application code until Milestone 3 is accepted and complete, then this file is accepted)

Prerequisite: Milestone 3 accepted and verified (`decisions/0014-milestone-3-plan.md`). Assumes schema **v3** with `animations` clips, `@motionforge/animation` sampler, runtime pose apply, and Studio timeline playback without per-frame React state.

## Context

README and `docs/ai/MASTER_PROMPT.md` §14 define Milestone 4 as: interaction engine, pointer events, click events, scroll animations, physics, particles, and shaders.

**Accepted when:** all interactions come from a validated registry; no arbitrary code runs (README §308).

§9 lists many triggers and actions. §8 lists externally driven animation (scroll, pointer, click). Milestone 7 owns the reusable effect **library** as productized templates; Milestone 4 owns the **engines and document fields** that those effects will compose later.

### Expected codebase after Milestone 3

- Schema v3 with `animations` (clips, transform tracks, keyframes, easing enum).
- `@motionforge/animation`: `sampleClip`, loop wrap, easing (no React, no Three.js).
- Runtime: `buildScene`, id-patch `SceneHandle`, `applyEvaluatedPose` / `restoreRestPose`, centralized playback clock in Studio and harness (not yet in vanilla runtime loop for exported sites).
- Studio: timeline edit + transport; interactions panel does not exist; `InteractionStore` is README-only.
- `assetManifest` exists but nothing loads URIs. No GLB, textures, physics, particles, or post-processing in the build path.
- KI-014: metallic materials without IBL; environment maps remain a candidate for this milestone or Milestone 5 (see options below).

## Options considered (with trade-offs)

### 1. One schema bump vs several

**Single v4** adds `interactions`, `physics`, `effects` (particles + post), and optional `settings.environment` in one migration. Fewer migrations, larger review.

**Staggered v4/v5/v6** inside the milestone subtasks: each subtask bumps version. More accurate history, more migration tests.

Recommendation: **one schema v4** at the start of implementation (M4.1), with **feature flags in the document** only where needed (e.g. `physics.enabled`). Empty defaults preserve “scene looks the same” after migrate. Subtasks add runtime behavior, not repeated version bumps.

### 2. Where the interaction registry lives

**Schema-only enums** in Zod; runtime imports the same types. Editor validates command payloads against the same union.

**Separate `@motionforge/interactions` package** duplicating enums unless generated.

Recommendation: **`packages/schema/src/interactions-registry.ts`** (and similar for actions) exporting const arrays + Zod `z.enum`. Runtime and editor import from `@motionforge/schema`. No second registry in Studio strings.

### 3. Runtime interaction dispatch vs Studio-only

Interactions must run in the exported runtime (Milestone 5), not only in Studio preview.

Recommendation: **`InteractionRuntime`** in `@motionforge/runtime` (Three.js + optional Rapier world). Studio preview mode attaches the same runtime module to the existing `SceneHandle`, wired from R3F pointer events on the document scene. Editor mode continues to use selection and gizmo; preview mode (new toggle) enables interaction raycasting without writing arbitrary JS.

### 4. Physics: Rapier placement

**`@react-three/rapier` in Studio only** is fast for editor prototyping but does not run in the vanilla harness or `@motionforge/react` without R3F.

**`@dimforge/rapier3d-compat` inside runtime** keeps one simulation path. Studio R3F reads rigid-body poses each frame from runtime (or runtime steps in `useFrame` via a thin adapter).

Recommendation: **Rapier in runtime** (`@dimforge/rapier3d-compat@0.21.0`, Apache-2.0). Studio uses a small bridge component; no physics logic in `apps/studio` business code. Do not install `@react-three/rapier` unless a later decision proves the compat API is insufficient (adds React-only coupling).

### 5. Scroll-driven animation

Scroll progress as **0..1 external driver** on existing clips (M3 model): document stores `interactions` that map scroll progress → `seekClip(clipId, time)` or → a dedicated `scrollBindings` block that references clip id + track subset.

Recommendation: **`scrollProgress` trigger** fires actions; **`setClipTime` action** (registry) with `clipId` and `timeExpression: { kind: "linearMap", scrollSource: "page", from: 0, to: 1, clipStart: 0, clipEnd: duration }`. Expression kinds are a closed discriminated union, not JS. Same sampler as timeline.

### 6. Particles and shaders scope

Full particle library (Milestone 7 categories) is out of scope.

Recommendation: **one particle preset** in schema: `particleBurst` effect ref on object with count, lifetime, initial speed, color (hex). Runtime spawns `THREE.Points` or a minimal instanced mesh; dispose on stop. **One post stack entry**: `bloom` with threshold/strength/intensity (addresses showcase neon readability without fake “shader editor”). Custom GLSL material nodes wait.

### 7. Studio UI for interactions

shadcn deferred (`decisions/0005-defer-shadcn-and-react-router.md`).

Recommendation: **Tailwind panel** “Interactions” (side or tabbed with hierarchy later). List rules, add rule wizard (trigger → target → action), inspector for registered fields only. Commands: `addInteraction`, `updateInteraction`, `deleteInteraction`, `setInteractionEnabled`. Undo like M2.

### 8. Preview mode vs play mode

Timeline **play** samples clips without firing interaction rules (M3). Product needs a mode where click/scroll works.

Recommendation: **Viewport mode enum** in `ViewportStore` (not document): `edit` | `timelinePreview` | `interactionPreview`. `interactionPreview` mounts `InteractionRuntime`, disables gizmo, enables pointer events on meshes. Top bar toggle; leaving mode restores edit. No fake “Export preview” button until M5.

## Decision

Proceed only after M3 is complete and this plan is **accepted**, one subtask at a time.

### In scope (Milestone 4)

**Interactions (registry)**

Triggers (v4 minimum): `sceneLoad`, `pointerEnter`, `pointerLeave`, `click`, `pointerDown`, `pointerUp`, `scrollProgress` (page vertical 0..1).

Actions (v4 minimum): `playClip`, `pauseClip`, `stopClip`, `toggleClip`, `setObjectVisible`, `setActiveCamera`, `setClipTime` (for scroll mapping), `triggerParticleBurst`.

Each rule: `id`, `name`, `enabled`, `trigger`, optional `targetObjectId` / `targetFilter`, `actions[]` with typed payloads referencing clip ids and object ids validated in cross-ref.

**Externally driven animation**

- Scroll and pointer (2D normalized device coords or viewport 0..1) may drive `setClipTime` or a future `setTrackValue` limited to one numeric channel in M4.1 follow-up if needed; M4.3 delivers scroll → clip time only.
- Pointer-over-3D: rotate object on pointer move uses `pointerMove` trigger + `setClipTime` or direct `applyEvaluatedPose` from driver state stored in runtime only (not document) unless owner chooses document keyframes (default: **runtime driver state**, not serialized per frame).

**Physics**

- Document: `physics: { enabled: boolean, gravity: Vec3 }`, per-mesh optional `rigidBody: { type: "fixed" | "dynamic" | "kinematic", collider: "box" | "sphere" | "mesh" }` (mesh collider only for primitives at first).
- Runtime: Rapier world step; sync transforms to `Object3D` for dynamic bodies; editor commands edit physics fields; undo restores.

**Particles**

- Document: `effects.particleSystems` record keyed by id; emitter attached to object id; `burst` preset params.
- Runtime: spawn/dispose; action `triggerParticleBurst` by system id.

**Post-processing / shaders**

- Document: `settings.postProcessing?: { bloom?: { enabled, strength, threshold, radius } }` (field names aligned with `postprocessing` API at implementation time).
- Runtime: `EffectComposer` path when enabled; dispose render targets on scene dispose. Studio viewport uses same runtime hook (may switch frameloop to `always` while bloom active + interaction preview, or demand + invalidate on step — prefer **invalidate on sim step** to match M3).

**Editor**

- Interaction commands and Interaction panel.
- Physics section in inspector for meshes.
- Particle system section (minimal).
- Post-processing in scene settings inspector.
- Preview toggle.

### Out of scope

- Arbitrary script actions, `eval`, URL `javascript:`, WASM from scene JSON.
- Full interaction list from §9 (double click, drag, touch-specific, animation complete, physics collision as trigger) unless listed in a subtask extension after core registry works.
- Rapier soft bodies, joints, character controller.
- GLB import, texture pipelines (Milestone 5 asset bundling may still only reference manifest URIs).
- `@motionforge/effects` product library (M7).
- AI-generated interactions.
- Multiplayer / networking.

### Proposed schema v4 additions (summary)

```ts
interactions: {
  rules: Record<string, InteractionRule>;
  ruleOrder: string[];
};
physics: {
  enabled: boolean;
  gravity: Vec3;
};
// mesh objects gain optional rigidBody?: RigidBodySpec
effects: {
  particleSystems: Record<string, ParticleBurstSystem>;
};
settings: {
  backgroundColor: string;
  postProcessing?: PostProcessingSettings;
  environment?: { kind: "none" } | { kind: "equirect"; mapAssetId: string }; // optional, owner decision
};
```

v3→v4 migration: copy all v3 fields; add empty `interactions`, `physics: { enabled: false, gravity: { x: 0, y: -9.81, z: 0 } }`, empty `effects.particleSystems`; do not change `metadata.updatedAt`.

### Package boundaries

| Package | Milestone 4 responsibility |
| --- | --- |
| `schema` | v4 Zod, registry consts, cross-ref for clip/object/camera ids in rules |
| `core` | v3→v4 migration, mutators for interaction/physics/effect records |
| `animation` | Optional `evaluateScrollMap(progress, spec)` helper (pure) |
| `runtime` | `InteractionRuntime`, `PhysicsWorld`, `ParticleBurstRunner`, `PostProcessingPipeline`; extend `SceneHandle.dispose` |
| `editor` | Interaction + physics + effect commands |
| `studio` | Panels, preview mode, wire R3F events → runtime callbacks |
| `react` | **Not yet** — thin preview in M4 only via runtime; `MotionCanvas` is M5 |

### Subtasks

#### M4.0 — This plan

Docs only.

#### M4.1 — Schema v4, registry, migration

- Preserve `scene-schema-v3.ts`; bump to `SCHEMA_VERSION = 4`.
- `interactions-registry.ts`, interaction rule schemas.
- Cross-ref: unknown clip id in action fails validate.
- Register v3→v4 in deserializer.
- Tests: migrated M3 fixture; reject unknown trigger/action type; reject clip id on missing clip.

#### M4.2 — Interaction runtime + registry execution

- `packages/runtime/src/interaction-runtime.ts`: load rules from document, subscribe to scene load, dispatch actions to existing animation controller interface (extracted from harness/Studio clock in M3).
- Unit tests with fake clock: click rule → `playClip` called.
- No Studio UI.

#### M4.3 — Studio interaction authoring + preview mode

- Interaction panel + commands.
- `ViewportStore` mode `interactionPreview`; pointer events on `SceneBridge` scene meshes.
- Tests: add rule, undo, preview mode does not mutate document on click.

#### M4.4 — Scroll-driven clip time

- `scrollProgress` trigger source: `window` scroll listener in Studio preview and runtime harness; progress 0..1.
- `setClipTime` action with linear map spec (schema-validated).
- Vitest on map function; manual owner checklist: scroll scrubs keyed camera/object clip in preview.

#### M4.5 — Physics (Rapier)

- Pin `@dimforge/rapier3d-compat@0.21.0` on **runtime** only; record in `DEPENDENCIES.md` after owner approves this plan’s dependency section.
- Inspector rigid body fields; commands.
- Runtime step loop; sync dynamic bodies.
- Tests: build scene with dynamic sphere, step sim, position changes; dispose releases world.

#### M4.6 — Particle burst

- Schema + runtime + `triggerParticleBurst` action.
- One Studio inspector block per system.

#### M4.7 — Bloom post-processing

- Pin `postprocessing@6.39.6` (peer `three` supports `0.187.0`); runtime composer; scene settings UI.
- Manual: neon torus in car reads closer to palette intent (KI-014 partial mitigation; env map still optional).

#### M4.8 — Acceptance

- Example `examples/interactive-hero/scene.v4.json` (small): click plays clip, scroll scrubs clip, optional burst.
- Runtime harness + Studio preview parity test: same clip time after same synthetic events.
- Owner sign-off: no `Function` or script in JSON; disabled rule does not run.

### Risks

| Risk | Mitigation |
| --- | --- |
| Interaction parity Studio vs export | Same `InteractionRuntime` module; M4.8 cross-test; M5 reuses it |
| Rapier WASM bundle size | Accept for M4; document size in exporter (M5) |
| Demand frameloop + physics step | `invalidate` after step; optional `always` only while sim running in preview |
| Pointer events vs editor selection | Modes mutually exclusive; gizmo off in preview |
| Registry drift | Single source in schema; tests enumerate all enum values |
| Post-processing peer three upper bound | Pin `postprocessing@6.39.6`; upgrade three stack together |

### Dependency research (not installed until M4.5 / M4.7 subtasks, owner approval)

`npm view` on 2026-12-08, Node `v26.14.0`.

| Package | Version | License | Peers / notes |
| --- | --- | --- | --- |
| `@dimforge/rapier3d-compat` | 0.21.0 | Apache-2.0 | WASM inlined; runtime only |
| `postprocessing` | 6.39.6 | Zlib | `three`: `>= 0.168.0 < 0.188.0` — OK with `0.187.0` |

Do **not** install `@react-three/rapier` or `@react-three/postprocessing` for the core runtime path; evaluate only if Studio wiring cannot call runtime directly.

## Consequences

- Milestone 5 export bundles must include wasm chunk for Rapier when `physics.enabled` (plan in `0016`).
- Milestone 7 effects become compositions of M4 registry actions + animation clips, not new execution paths.
- Environment map field optional; if deferred, KI-014 note stays until enabled.

## Open questions for the owner

1. **Schema v4 monolith** — Accept one v4 migration for interactions + physics + particles + bloom?
2. **Preview modes** — Accept separate `timelinePreview` (M3) vs `interactionPreview` (M4) vs single “Preview” that runs both clip playback and rules?
3. **Physics default** — Accept `physics.enabled: false` globally until user turns on?
4. **Bloom in M4** — Accept minimal bloom as the only post effect in M4, or defer all post to M5?
5. **Environment map** — Include optional `settings.environment` equirect asset ref in v4, or wait for asset bundling (M5)?
6. **Pointer-driven rotation** — Accept runtime-only driver (not keyframed in JSON) for pointer-move → object rotation in M4.4+, or skip pointer drivers until M7?