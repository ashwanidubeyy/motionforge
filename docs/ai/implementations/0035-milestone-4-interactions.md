# 0035 – Milestone 4 interactions, physics, particles, bloom

Date: 2026-12-09
Milestone / task: M4.1–M4.8 per `decisions/0015-milestone-4-plan.md`
Status: complete

## Objective

Ship schema v4 (registry-only interactions, physics, effects, post-processing), runtime engines, editor commands, and Studio authoring/preview on top of M3.

## What was implemented

- Schema `SCHEMA_VERSION = 4` with v3 preserved in `scene-schema-v3.ts`, v3→v4 migration, interaction registry, cross-ref validation.
- `@motionforge/animation` `evaluateScrollMap` for closed linear scroll→clip-time maps.
- Runtime `InteractionRuntime`, Rapier `PhysicsWorld`, `ParticleBurstRunner`, `PostProcessingPipeline`, `createSceneRuntimeExtensions`.
- Editor M4 undoable commands; Studio Interactions panel, interaction preview mode, inspector sections (rigid body, scene physics, bloom).
- Example `examples/interactive-hero/scene.v4.json`.

## Files created or modified

- `packages/schema/src/*` – v4 schema, registry, cross-ref, validate-v3.
- `packages/core/src/migrations/migrate-v3-to-v4.ts`, `scene-interaction-edits.ts`.
- `packages/animation/src/evaluate-scroll-map.ts`.
- `packages/runtime/src/interaction-runtime.ts`, `physics-world.ts`, `particle-burst-runner.ts`, `post-processing-pipeline.ts`, `scene-runtime-extensions.ts`.
- `packages/editor/src/m4-*`, `payload-equal.ts`, `apply-command.ts`.
- `apps/studio/src/components/InteractionsPanel.tsx`, viewport bridge, inspector sections, `viewport-store.ts`.

## How it works (key design, data flow)

Document rules are validated enums only. `InteractionRuntime` dispatches to `ClipPlaybackPort`, `SceneHandle` visibility/camera APIs, and `ParticleBurstRunner`—no script execution. Studio `interactionPreview` mounts the same runtime module; edit mode keeps gizmo/selection. Physics steps in `useFrame` when preview enables Rapier; bloom uses `postprocessing` when `settings.postProcessing.bloom.enabled`.

## Public APIs / types added

- Schema: `SceneInteractions`, `ScenePhysics`, `SceneEffects`, interaction triggers/actions, `ClipTimeLinearMap`.
- Runtime: `InteractionRuntime`, `createSceneRuntimeExtensions`, `ClipPlaybackPort`.
- Editor: `createAddInteractionCommand`, `createSetRigidBodyCommand`, `createSetBloomCommand`, etc.

## Dependencies added (exact versions)

- `@dimforge/rapier3d-compat@0.21.0` (runtime, studio)
- `postprocessing@6.39.6` (runtime)

## Verification (real results)

- typecheck: pass (`tsc` schema, core, animation, runtime, editor, studio)
- lint: pass (schema, core, runtime, editor, animation, studio)
- tests: schema 26, animation 12, core 40, runtime 45, editor 12, studio 184 — all pass
- manual check: not run in browser this session (owner preview checklist still recommended)

## Incomplete / TODO

- Interactions panel: rule name/trigger/action editing is minimal (add/delete/enable only); full registry wizard deferred.
- `settings.environment` equirect: schema + cross-ref only; no runtime IBL load (KI-014 partial mitigation via bloom only).
- Harness does not yet wire `createSceneRuntimeExtensions` (Studio + unit tests cover dispatch); export/harness parity test in M4.8 plan partially met via `InteractionRuntime` vitest.
- `timelinePreview` viewport enum value reserved; wiring still tied to playback store.
- Particle inspector UI for per-system authoring not added (schema/commands exist via `upsertParticleSystem`).
- `triggerParticleBurst` action not wired in interactive-hero example rules (system defined for future rule).

## Related docs (decisions, earlier implementations)

- `decisions/0015-milestone-4-plan.md`
- `0033-milestone-3-animation.md`

## Supersedes (if any)

none