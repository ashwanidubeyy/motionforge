# 0014 – Milestone 3 plan

Date: 2026-12-08
Status: **accepted** (implemented `0033`; owner M3.8 manual acceptance recorded 2026-12-08 in `implementations/0034-milestone-3-acceptance.md`)

## Context

Milestone 2 editor work through M2.16 is owner-verified (2026-12-08). M2.17 Playwright smoke is code-complete (`implementations/0032-m2-17-playwright-smoke.md`). On 2026-12-08, `pnpm test:e2e` reported 2 passed. The owner browser spot-check and manual translate-gizmo pass in `decisions/0013-m2-17-gizmo-e2e-manual.md` are still open. This plan does not close M2.17.

Milestone 3 in `docs/ai/MASTER_PROMPT.md` §14 and README is: animation data model, timeline, keyframes, playback, easing, preview. Accepted when timeline playback in Studio matches runtime playback for the same document.

§8 lists a larger engine (blending, animation events, scroll and pointer drivers). §9 and Milestone 4 own interactions, scroll, pointer, click, physics, particles, and shaders. Those stay out of Milestone 3.

### What the code does today

Dependency direction in the repo: `@motionforge/schema` (Zod, no React, no Three.js) → `@motionforge/core` (serialize, migrate, factory, document mutators) → `@motionforge/runtime` (Three.js `buildScene` / `SceneHandle` patches) and `@motionforge/editor` (command objects, undo, transactions; schema + core only). Studio (`apps/studio`) calls the editor executor, which is the production writer, then autosaves. `SceneBridge` diffs the document and patches the handle by id (`decisions/0012-patch-versus-rebuild.md`).

- `SCHEMA_VERSION` is `2`. `sceneDocumentSchema` is a strict object: metadata, settings, cameras, lights, materials, objects (`mesh` | `group`), `rootIds`, `assetManifest`. No animation fields. `deserializeScene` is JSON parse → `SceneMigrationManager` → validate (`decisions/0003-core-migration-and-result-types.md`). v1→v2 is `packages/core/src/migrations/migrate-v1-to-v2.ts`.
- Object transforms are local, Euler XYZ radians (`decisions/0002-scene-document-flat-structure-and-rotation.md`). Runtime writes them with `applyTransformToObject3D`.
- `diffScenes` (`apps/studio/src/viewport/scene-sync/diff-scenes.ts`) compares objects, materials, lights, cameras, and background. An animation-only document change produces **no operations**. `planDocumentSync` then returns `advance-synced` and does not invalidate the viewport.
- The viewport `Canvas` uses `frameloop="demand"` (`decisions/0006-editor-camera-and-demand-frameloop.md`). Playback has to call `invalidate()` each frame. There is no `useFrame` animation loop.
- `TimelinePanel` is a 2rem footer label (`--height-timeline-bar: 2rem`). It does not edit or play anything.
- Gizmo drags do not write the document until drag end, and that write is one `setTransform` (`decisions/0010-transform-gizmo-one-write.md`). Inspector slider drags use a coalesced transaction.
- Commands already include `updatedAt` before/after. Undo restores the previous timestamp and does not call `touchMetadata`.
- Autosave runs after committed commands, undo/redo, and document replace. Playback must not autosave and must not mark the explicit-save dirty baseline.

## Options considered (with trade-offs)

### 1. Schema: stay on v2 with an optional field, or bump to v3

A new required `animations` object on a strict schema rejects every current file at validate time. An optional field avoids a version bump but leaves two shapes in memory (`animations` missing vs empty) and makes later required clip rules harder.

Recommendation: **schema v3**. Keep the v2 schema module the way v1 is kept. Register v2→v3 on the default migration manager. The step copies every existing field, sets `animations` to `{ clips: {}, clipOrder: [] }`, and does not change `metadata.updatedAt`. v1 files still chain 1→2→3. `examples/product-showcase/car.json` stays `schemaVersion: 2` on disk. Opening it migrates in memory. The next download is v3. Empty animations must build and render the same scene as v2.

### 2. One implicit timeline, or named clips

A single timeline is a smaller UI. Milestone 4 actions are "play animation", "pause animation", "reverse animation", and "toggle animation", which need a clip identity. Adding clips later is another migration.

Recommendation: **named clips in the document now.** `clipOrder` is the stable order. No `activeClipId` and no playhead in the document. Studio holds the active clip id in a store that updates on user action, not per frame. The first UI can create and edit one clip; the schema allows more than one.

### 3. Which properties are keyed

§8 lists number, vector, color, and rotation interpolation. The milestone sentence is satisfied by transform tracks. Color, material, light, camera, and visibility tracks each need runtime writers beyond `applyTransform` and a larger inspector.

Recommendation: **absolute tracks for `position`, `rotation`, and `scale` only.** Rotation keyframes are Euler XYZ radians, matching the document, interpolated per component. Quaternion slerp, bezier graph tangents, and non-transform properties wait. Component-wise Euler can gimbal-pop; that limitation is recorded, not papered over with a second rotation representation.

Scale components stay non-zero (`scaleSchema`). Sampled scale never writes `0`.

### 4. Where sampling lives

Putting interpolation in runtime forces Three.js into unit tests of easing. Putting it in editor pulls playback policy into undo. Putting it in core mixes clock math with migration.

Recommendation: **new workspace package `@motionforge/animation`.** It depends only on `@motionforge/schema`. It exports easing, time wrapping, and `sampleClip`. It does not import React, Three.js, runtime, or editor. Runtime applies a sample to an existing `SceneHandle`. Editor stores keyframes and does not sample. No GSAP and no other new npm package. Easing is a closed enum, never a string of code.

### 5. Rest pose vs auto-key

If playback writes `object.transform` every frame, undo, autosave, and id-patch fight the playhead. The document transform has to stay the rest pose.

Two authoring models:

- **Explicit capture (recommended):** Edit mode shows the rest pose. The gizmo and inspector still use `setTransform`. "Add keyframe" copies the current rest channels onto the active clip at the playhead time. Play and pause sample the clip onto Three.js objects only. Stop returns to edit mode, restores the rest pose, and keeps the playhead time. Gizmo and transform fields are disabled while playing or paused.
- **Auto-key:** A gizmo drag while paused writes keyframes. That matches other 3D editors and is a larger change to `EditorTransformControls` and the inspector. It is the main product fork.

Recommendation: **explicit capture for Milestone 3.** Auto-key is deferred unless the owner answers otherwise below. One gizmo drag remains one `setTransform`. One keyframe-diamond time drag is one coalesced `updateKeyframe` transaction.

### 6. Demand frameloop during playback

Switching the canvas to `frameloop="always"` is simple and keeps the GPU busy after stop unless something switches it back. Staying on demand matches decision 0006: the transport rAF calls `invalidate()` while `mode === "playing"` and stops the loop on pause or stop.

Recommendation: **stay on demand.** The playhead label and diamond position update through DOM refs inside that rAF. Zustand (or any React state) may store `mode`, `activeClipId`, `speed`, and `loop` display, and those change on button clicks only. `currentTime` is not React state.

## Decision

Proceed only after the owner accepts this file, one subtask at a time, in the order below. M3.0 is this document. Do not start M3.1 in the same turn as acceptance unless the owner says to implement it.

### In scope

- Schema v3 `animations` and a lossless v2→v3 migration.
- Clips with `duration` (seconds, finite, `> 0`) and `loop` (`"none"` | `"repeat"`).
- Tracks: one per `(clip, target object id, property)` where property is `position`, `rotation`, or `scale`. Targets are mesh or group ids. Local transforms. A group track moves the group; children keep their own local transforms.
- Keyframes: `id`, `time` (seconds, `>= 0`, `<= duration`, unique per track), `value`, `easing` applied from that key toward the next. Easing enum: `linear`, `easeInQuad`, `easeOutQuad`, `easeInOutQuad`, `easeInCubic`, `easeOutCubic`, `easeInOutCubic`, `hold`.
- Before the first key, and after the last key, the sample holds the nearest key. `hold` holds the current key until the next key time. Unkeyed channels keep the rest transform. `repeat` wraps time into `[0, duration)`.
- Commands and undo for create/rename/delete clip, set duration, set loop, add/delete track, add/update/delete keyframe, and move key time. `deleteObject` also removes tracks whose target is in the deleted subtree, and the command payload stores those tracks for undo.
- Runtime `applyEvaluatedPose` / `restoreRestPose` on the existing handle. No scene rebuild for a time change. No new GPU resources.
- Studio timeline: transport (play, pause, stop), speed control (transport state, default `1`, not a command), clip picker, ruler, track rows, keyframe diamonds, easing control, add keyframe. Tailwind tokens already in Studio. No shadcn.
- A small runtime-harness play control in M3.8 so the same fixture can be watched outside Studio.
- Shared fixture under `examples/` (new file, not a rewrite of `car.json`) used by runtime and Studio tests.

### Out of scope

- GSAP, bezier handles, custom easing expressions, quaternion tracks.
- Color, material, light, camera, visibility, or morphology tracks.
- Blending, animation events, delay, ping-pong, reverse, and repeat counts.
- Scroll, pointer, click, or other external drivers (Milestone 4).
- Writing the playhead or sampled matrices into the scene document.
- Per-frame React `setState`, Zustand updates, or editor rerenders.
- Executing code, strings, or AI output from the document.
- Changing `car.json` from authored v2. Changing gizmo e2e policy in `0013`.
- New npm dependencies. New Playwright cases. Marking M2.17 verified.

### Proposed document shape

```ts
animations: {
  clips: Record<
    string,
    {
      id: string;
      name: string;
      duration: number;
      loop: "none" | "repeat";
      tracks: Record<
        string,
        {
          id: string;
          targetId: string;
          property: "position" | "rotation" | "scale";
          keyframes: Array<{
            id: string;
            time: number;
            value: { x: number; y: number; z: number };
            easing:
              | "linear"
              | "easeInQuad"
              | "easeOutQuad"
              | "easeInOutQuad"
              | "easeInCubic"
              | "easeOutCubic"
              | "easeInOutCubic"
              | "hold";
          }>;
        }
      >;
    }
  >;
  clipOrder: string[];
}
```

Validation beyond Zod field types:

- Clip, track, and keyframe ids match their record keys and are unique inside the animation block. They must not reuse an object, light, camera, or material id (same cross-ref set as today, extended).
- `clipOrder` lists each clip once and no unknown ids.
- At most one track per target and property inside a clip.
- Keyframe times are sorted, unique, and inside `[0, duration]`.
- `position` and `rotation` values are finite vec3. `scale` values are non-zero finite components.
- `targetId` exists in `objects`.

Playback state that must **not** be in the document: mode (`editing` | `playing` | `paused`), playhead time, speed, active clip id.

### Package boundaries

| Package | Milestone 3 responsibility |
| --- | --- |
| `schema` | v3 types, Zod, cross-ref. No clock. |
| `core` | v2→v3 migration; `createDefaultScene` / empty scene include empty `animations`; id factories for clip, track, and keyframe (existing `nanoid` helper). No sampler. |
| `animation` | Easing and `sampleClip(clip, timeSeconds)`. Schema only. |
| `runtime` | Apply a sample to `Object3D` local transforms; restore rest pose from the document. Depends on schema, animation, and `three`. |
| `editor` | Command payloads and undo. No import of animation, runtime, React, or Three.js. |
| `studio` | Executor calls for those commands; transport rAF; timeline UI; autosave only on committed commands. |
| `runtime/harness` | M3.8 play control using the same apply function. |

`diffScenes` stays ignorant of `animations`. A keyframe edit must not emit `updateTransform`. The transport subscribes to the scene document. On a document change while playing or paused, it re-applies the sample after the bridge has patched (missing object ids are ignored; a following frame covers subscriber order). In editing mode it does not write object matrices.

While playing or paused, `SceneBridge` may still patch non-transform fields. If a patch includes `updateTransform` for a previewed id, the transport re-applies the sample so the rest pose does not stick. Editing mode leaves today's patch behavior in place.

Each playing frame: advance time, `sampleClip`, `applyEvaluatedPose`, `refreshSelectionOutline()`, `invalidate()`. No React state write on that path.

### Subtasks

#### M3.0 — This plan

Docs only. Stop.

#### M3.1 — Schema v3 and migration

Files:

- Add `packages/schema/src/scene-schema-v2.ts` by moving today's v2 schema (same pattern as `scene-schema-v1.ts`).
- `packages/schema/src/scene-schema.ts` becomes v3 (`SCHEMA_VERSION = 3`) and adds `animations`.
- New animation Zod in `packages/schema/src/animation-schema.ts` (or the same file if it stays small).
- `packages/schema/src/cross-ref.ts`, `create-empty-scene.ts`, `validate.ts`, `index.ts`, schema tests.
- `packages/core/src/migrations/migrate-v2-to-v3.ts`, register it in `scene-deserializer.ts` after v1→v2.
- `scene-factory.ts` default scene.
- Test and Studio literals that build a `SceneDocument` by hand must include `animations`. Prefer `createDefaultScene` / `deserializeScene` over new handwritten documents.

Tests:

- v2 fixture, including `car.json` and the v1 primitives fixture, migrates to v3 with empty animations, same objects and materials, same `updatedAt`.
- v1 still migrates through v2 to v3.
- Reject duplicate track, unknown target, key time outside duration, zero scale, bad easing, `schemaVersion: 4`.
- Empty v3 `buildScene` still succeeds for the migrated car (runtime test may land in M3.4 if M3.1 stops at schema/core; M3.1 at least typechecks runtime).

No timeline UI and no playback.

#### M3.2 — `@motionforge/animation`

New package patterned on `packages/editor`: `package.json`, `tsconfig.json`, `eslint.config.js`, `vitest.config.ts`. ESLint rejects `react`, `react-dom`, `three`, `@react-three/*`, `@motionforge/runtime`, and `@motionforge/editor`. Dependency: `@motionforge/schema` at `workspace:*` only. `pnpm-lock.yaml` gains the workspace importer. No npm package add.

Exports: easing functions, `resolveClipTime`, `sampleClip`.

Tests (no jsdom, no Three.js): endpoint values are exact; linear midpoint; each named ease hits 0 and 1 at the segment ends; `hold`; time before the first key and after the last; `repeat` wrap; unkeyed property omitted; two targets in one clip.

#### M3.3 — Commands

Files: `packages/editor/src/command-types.ts`, `create-command.ts`, `apply-command.ts`, `payload-equal.ts`, `index.ts`, `editor-history.test.ts`. Core id factories if Studio needs to build records before `execute`. `deleteObject` payload gains the removed tracks.

Coalesce inside an open transaction when the command type and target key match (same keyframe id for time or value drags; same clip id for a duration drag). Equal before/after pushes nothing. Undo restores `updatedAt` and the previous keyframes.

Tests: add key, undo, redo; move time coalesces to one history entry; delete object drops tracks and undo restores them; duration change that would leave a key outside the range returns a `CoreResult` error and does not mutate; rejected command does not mark history.

No Studio UI in this subtask. Studio executor already runs `CommandDraft`; wiring buttons is M3.5.

#### M3.4 — Runtime pose apply

Files: `packages/runtime/src/clip-pose.ts`, `index.ts`, `package.json` dependency `@motionforge/animation` `workspace:*`, a vitest file next to the other runtime tests.

`applyEvaluatedPose(handle, document, sample)` writes sampled channels and rest-pose channels for any object included in the sample's target set so a missing channel does not keep a stale preview value. `restoreRestPose(handle, document, objectIds)` writes `object.transform`. Unknown ids no-op. `dispose` behavior stays as it is. Do not start `requestAnimationFrame` inside runtime.

Tests: build a small v3 document, seek mid-clip, read `position` / `rotation` / `scale`, restore rest, confirm a second seek matches `sampleClip`, dispose still releases geometries.

#### M3.5 — Timeline editing in Studio (edit mode)

Files:

- `apps/studio/src/components/TimelinePanel.tsx` and small children under `apps/studio/src/components/timeline/`.
- `apps/studio/src/constants/ui.ts` for labels.
- `apps/studio/src/index.css` timeline height (replace the 2rem stub with a panel tall enough for transport, ruler, and rows; keep existing color tokens).
- `apps/studio/src/actions/` command wrappers that call `executeSceneCommand` / transactions.
- Store for active clip id and playhead **cursor** used by the editor UI. Updating the cursor on scrub is a user event, not a frame callback. Do not put per-frame time here.

Behavior, editing mode only:

- Create clip (default name `Clip`, duration `5` seconds, loop `none`) when the user asks. Do not invent a clip during migration.
- Add keyframe on the selected object at the cursor time, value from that object's rest transform, one track per channel, one undo entry.
- Drag a diamond in time: `beginSceneTransaction` / coalesced steps / `commitSceneTransaction`.
- Delete selected key. Easing `<select>` writes `updateKeyframe`.
- Duration and loop fields are commands.
- Viewport stays on the rest pose. Playback buttons can be visible and disabled until M3.6, or omitted until M3.6. Do not fake play.

Tests: Testing Library for add key, undo, and disabled state when nothing is selected. Command tests stay in the editor package.

#### M3.6 — Playback

Files: `apps/studio/src/playback/` (clock class, rAF start/stop, DOM playhead). `TimelinePanel` transport buttons. `ViewportCanvas.tsx` only if a callback must reach `invalidate` (prefer a ref registered beside `refreshSelectionOutline`, not a new React state channel).

Behavior:

- Play starts rAF. Pause stops rAF and holds the sampled pose. Stop sets mode to `editing`, restores rest pose, leaves the playhead time where it was.
- Speed is local transport state (suggest `0.25`, `0.5`, `1`, `2`). Not undone.
- Loop uses the clip's `loop` field.
- Open JSON, New scene, and leaving the page cancel rAF and restore or drop the handle with the existing lifecycle. They already clear history on replace.
- Playing does not call `executeSceneCommand`, autosave, or dirty the explicit-save baseline.
- Gizmo and inspector transform/geometry fields that write transforms are disabled while mode is not `editing`. Other inspector fields (material, light, name) still work.
- Test the clock with a fake timer: N ticks do not call a Zustand `setState` spy. Assert mode changes only on play/pause/stop.

#### M3.7 — Preview vs document sync

Files: `apps/studio/src/playback/` subscriber, `scene-bridge-document-sync.ts` only if a test shows `advance-synced` drops a needed signal (prefer the playback subscriber over teaching `diffScenes` to move objects).

Tests:

- Keyframe-only edit does not emit `updateTransform`.
- While paused, a key move updates the Three.js position to the new sample.
- While editing, a `setTransform` still patches as today and does not create a key.
- Delete animated object: handle loses the object, undo restores object and tracks, pose matches.
- Selection outline `update()` runs on a play tick without `rebuild` allocating a new helper.

#### M3.8 — Shared fixture and acceptance

- Add a small v3 JSON example (one mesh, one clip, position keys). Do not replace `car.json`.
- Runtime test and a Studio test both seek that file to the same times and read the same local translation.
- Harness (`packages/runtime/harness/main.ts`): play/pause/stop using `applyEvaluatedPose`. Vanilla DOM time label, no React.
- Owner manual checklist (not claimed by the agent): migrated car still looks the same and accepts a transform undo; a keyed cube plays, pauses, stops back to the rest pose; one diamond drag is one undo; reload from autosave keeps keyframes; materials stay editable during pause.

Milestone 3 is not complete until that acceptance and the owner sign-off are recorded. M3.8 does not add a Playwright spec.

### Risks

- v3 touches every handwritten `SceneDocument`. Missed literals fail typecheck; that is the signal to fix them. Do not weaken the schema to optional to hide a miss.
- Playback and id-patch can fight. The mitigation is rest-pose vs sample ownership above. The regression test is in M3.7.
- `advance-synced` ignores animation edits. If the transport forgets to re-sample, the viewport stays on the old pose while the document is right. M3.7 covers that.
- Demand mode looks frozen if play forgets `invalidate()`.
- A Zustand `currentTime` would rerender the shell every frame and violate §10. The M3.6 spy test is the guard.
- Euler component interpolation can take a long arc. Do not switch to quaternions inside the milestone without a new decision.
- Subscriber order between `SceneBridge` and the transport can apply a sample one frame late. Applying again on the next rAF, and ignoring unknown ids, is the intended tolerance.
- `deleteObject` payloads grow by the removed tracks. Acceptable at Milestone 3 scene sizes. Do not snapshot the whole document (decision 0011).
- StrictMode must not leave a second rAF running. Start/stop the loop in an effect cleanup the same way other listeners are cleaned up.
- KI-010: do not sample scale `0`. KI-014 is unchanged (no environment map in this milestone).

## Consequences

- No application code, package, or lockfile change ships with M3.0.
- The first implementation subtask is M3.1, and only after this status moves to accepted.
- Milestone 4 can name clips in actions without another animation migration, as long as this clip model is kept.
- GSAP remains unused. If a later milestone wants it, that needs a dependency review in `DEPENDENCIES.md` first.

## Open questions for the owner

Answer these before M3.1. The recommendations above are the defaults if you accept the plan as written.

1. **Auto-key.** Accept explicit "Add keyframe" from the rest pose, with the gizmo disabled during play/pause? Or require gizmo-writes-keyframes while paused in Milestone 3?
2. **Clips.** Accept named clips in v3 with the UI starting at one user-created clip? Or a single implicit timeline and a later migration?
3. **Properties.** Accept position, rotation (Euler XYZ), and scale only? Or include material color in Milestone 3?
4. **Package.** Accept `@motionforge/animation` (schema only, no new npm packages, no GSAP)?
5. **Stop behavior.** Accept stop → editing mode, rest pose restored, playhead time kept? Or should stop also reset time to 0?
6. **Default clip length.** Accept `5` seconds when the user creates a clip?
7. **M2.17.** Leave M2.17 unverified until your browser spot-check and manual gizmo pass, even though `pnpm test:e2e` was 2 passed on 2026-12-08?
