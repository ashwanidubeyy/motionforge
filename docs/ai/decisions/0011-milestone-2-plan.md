# 0011 – Milestone 2 plan

Date: 2026-12-07
Status: **accepted** (owner 2026-12-07; implementation only per subtasks below)

## Context

Milestone 1 is closed (`implementations/0013-milestone-1-verification.md`, owner sign-off 2026-12-07). README Milestone 2 is the professional editor: hierarchy, inspector, geometry, materials, lights, cameras, command system, undo and redo. Milestone 2 is done when every edit goes through commands, undo and redo work, and one gizmo drag is one undo entry.

**Approved as recommended:** materials shared by id; command objects with before/after payloads; transactions and coalescing; degrees in the inspector; `group` as a schema type; new `@motionforge/editor`; **Tailwind only (no shadcn)**; **localStorage autosave in M2.13**.

Primary architecture references: `docs/ai/MASTER_PROMPT.md` (when present in git) sections 4–7, else README sections 5–7. Testing discipline: README section 14.

**Fixture and prompt verification (2026-12-07, docs session):** Owner reports committing `examples/product-showcase/scene.v1-export.json`, `examples/product-showcase/scene.v2-target.json`, and the full `docs/ai/MASTER_PROMPT.md`. At **HEAD `1953b82`** in the workspace used for this update, `git ls-files` lists only the 12-line `MASTER_PROMPT.md` stub and **does not** list the showcase JSON paths; the directory is absent on disk. Re-run `git ls-files examples/product-showcase/` after the owner’s commit is on the branch before M2.2. Until then, M2.2 stays blocked in `PROJECT_STATE.md` with a verification note in KI-011.

**MASTER_PROMPT vs this plan:** A full product prompt does not change the technical choices recorded here if it matches README architecture (schema → core → editor → runtime → Studio). It replaces the KI-002 stub as the memory bootstrap and satisfies `.cursor/rules` that cite MASTER_PROMPT §§4–7. No subtask reorder or schema contract change is required solely because the full prompt landed.

Post–M1 maintenance (`implementations/0014-scene-bridge-lifecycle.md`) addressed part of expanded **M2.0** before coding M2.1; M2.0 acceptance in the checklist still requires explicit sign-off against the criteria below.

## Options considered (with trade-offs)

### 1. Materials: shared by id, or inline on each mesh

Shared record (`materials` plus `mesh.materialId`):

- Matches the runtime today: one `MeshStandardMaterial` per `SceneHandle`, tracked by `ResourceManager`, not disposed when a mesh is removed (`material-factory.ts`, decision 0004).
- The car’s wheels can share one material. An inspector edit updates every user of that material.
- Disposal needs a reference count. Disposing a material another mesh still uses is a GPU bug. `releaseMeshGeometry` today releases geometry only, which is the right instinct for a shared material.
- The inspector has two selections: the mesh (which material it uses) and the material (color, roughness, metalness, emissive).

Inline material on the mesh:

- Disposal is local: remove the mesh, dispose its material.
- The current shared default has to be cloned per mesh.
- Changing “the wheel material” means repeating the edit. Undo payloads are larger.

Recommendation: **shared materials by id.** Migration of every v1 mesh points at one default material whose values match `MaterialFactory` (`#b8b8b8`, metalness `0.05`, roughness `0.7`, emissive `#000000`, emissiveIntensity `0`).

### 2. History: inverse commands, snapshots, or patches

Inverse command objects:

- Small. A gizmo drag is one `setTransform` with a before transform and an after transform.
- Easy to get wrong for delete and group (subtree, `rootIds`, material ids).
- `touchMetadata` in `scene-document-edits.ts` sets `updatedAt` from `new Date()`. An inverse that re-runs the mutator will not restore the previous timestamp.

Full document snapshots:

- Exact and deterministic, including `updatedAt`.
- A Milestone 2 scene has no embedded assets (README section 6 forbids base64). A few dozen snapshots are small.
- The history entry is “the document before and after”, which is a weaker fit for a named command list and gets expensive once animation tracks exist.

JSON patches:

- Compact and deterministic if generated from before and after.
- Another diff beside `diff-scenes.ts`. Array order in `rootIds` is a classic patch bug.

Recommendation: **command objects with an explicit before/after payload for the records they change.** Delete and group store the affected objects (a partial snapshot), not a reconstructed inverse. Undo writes that payload back, including the previous `metadata.updatedAt`, and does not call `touchMetadata`. A transaction keeps one document copy at `begin` so cancel is exact.

### 3. Transactions and coalescing

`setDocument` on every slider tick would push one undo entry per event and, with today’s bridge, rebuild the viewport each time (KI-012).

Recommendation:

- `begin(label)` / `commit()` / `rollback()` on the history machine.
- While a transaction is open, mutators update the working document immediately. History stores one entry on commit. `rollback` restores the document from `begin`.
- Coalesce inside the transaction: same command type and same target keep the original `before` and replace `after`. If they are equal at commit, push nothing.
- Gizmo: do not write the document during the drag (decision 0010). On drag end, execute one `setTransform`. Capture `before` when dragging starts. If the document transform for that id changes during the drag, abort and resync the object from the document.
- Inspector text and number fields commit on blur or Enter until id patching exists. Continuous sliders use a transaction only after M2.6, so a drag does not call React `setState` per frame (README section 12).

### 4. Rotation display

Decision 0002 already stores radians, Euler XYZ, matching Three.js. The inspector is the conversion boundary.

Recommendation: **degrees in the inspector, radians in the document.** Format from the document value. Write radians only when the field text differs from that formatted value, so a blur does not replace `0.4` with a rounded conversion. Spot `angle` uses the same rule. The car torus uses `rotation.x = π/2` in JSON, which is 90 degrees on screen.

### 5. Groups: a schema type, or a flag on meshes

A flag on a mesh still requires geometry and a material, and the runtime would build a mesh for an empty parent.

A `group` object is id, name, `parentId`, transform, visible. No geometry and no `materialId`. The runtime builds a `THREE.Group`. `parentId`, `rootIds`, descendant delete, and `reparentObject` already exist for meshes.

Impact:

- Transforms stay local. The gizmo attaches to the group; children keep their own document transforms.
- `diff-scenes.ts` is typed around `MeshObject` and treats `name`, `visible`, and geometry as a mesh replace. Groups need their own patch operations (M2.6).
- Raycasts hit meshes. Selecting a group is a hierarchy action. The outline is a `BoxHelper` on the group.
- Clicking a child selects the child.

Recommendation: **schema v2 `type: "group"`.** v1 files have no groups, so migration adds nothing.

### 6. Where commands live

`packages/core` already has the document mutators (`addObjectToScene`, `removeObjectFromScene`, `setObjectTransform`, `setSceneBackgroundColor`). History and transactions are editor policy.

`packages/editor` (`@motionforge/editor`) depending only on `@motionforge/schema` and `@motionforge/core`:

- Matches README section 5.1: schema and core feed the editor; the editor does not import runtime, React, or Three.js.
- Undo tests run in Vitest without jsdom.
- Studio keeps the Zustand `HistoryStore` as a thin holder that calls the pure history machine, then `applyDocumentEdit`.

Putting the history machine in core avoids a package and mixes editor policy into serialization. Putting it only in Studio makes the command tests depend on React and blocks later exporter or AI use of the same commands.

Recommendation: **new `@motionforge/editor`.** Core keeps pure mutators and gains the extra mutators v2 needs (geometry, material, light, camera, parent, visibility, rename, group). No new npm dependency.

### 7. shadcn/ui now, or Tailwind only

Decision 0005 deferred shadcn until the inspector needed shared controls. The inspector is numeric fields, hex colors, checkboxes, and labels. Studio already has Tailwind 4 tokens (`bg-editor-panel`, `text-editor-muted`, focus rings).

shadcn `4.24.1` is a CLI. It copies components; it is not a runtime library. A current shadcn v4 app also pulls `radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`, and `tw-animate-css`, plus a second token layer. `radix-ui@1.8.3` depends on the full primitive set (tree-shakeable: `sideEffects: false`) and adds a large lockfile surface. Licenses are MIT, Apache-2.0, and ISC (see Dependency research). None of that is required to edit a number.

Recommendation: **stay on Tailwind.** Add small Studio fields (`NumberField`, `ColorField`, `CheckboxField`) next to the existing chrome. Revisit shadcn when a dialog, menu, or command palette is actually in scope. Pins below are research, not an install list.

### 8. Autosave: localStorage or IndexedDB, and which milestone

README Milestone 2 acceptance does not mention autosave. KI-009 scheduled it for Milestone 2. The useful hook is “a command just committed” or “a document was replaced”. That hook does not exist until M2.8. Saving on a timer during a slider drag would persist intermediate state the undo stack does not keep.

localStorage: synchronous read at startup, no dependency. The usual per-origin quota is about 5 MiB. This quota was not measured in this browser. A Milestone 2 document has no binary assets, so the car scene and a long undo stack of JSON are far under that quota. `QuotaExceededError` must be shown and must leave the previous save in place.

IndexedDB: much larger origin quota, async, and the right place once asset blobs exist (later milestones). `idb@8.0.4` (ISC, no `engines`, no peers) is the usual helper. It is not proposed for install.

Corrupt data: store `{ storageVersion, savedAt, document }`. Load through `deserializeScene` (migrate, then validate). On failure, keep the raw string under a quarantine key, open the default scene, and show the existing viewport error banner. Do not delete the only copy until the user dismisses it.

Multi-tab: last write wins. Acceptable for this milestone.

Recommendation: **Milestone 2, after the executor (M2.13), localStorage, no new dependency.** It can move later without reopening M2.1–M2.12. Named projects and asset bytes stay out of this milestone.

## Decision

Proceed only after approval, in the order below. M2.0 is a one-line typecheck repair so later sessions can trust `typecheck`. M2.1 is the schema gate: v2 without the migration step makes every Milestone 1 file fail `deserializeScene` (`No migration path from version 1 to version 2`).

### Schema v2 contract

Keep the current Zod schema as the v1 schema. `SCHEMA_VERSION` becomes `2`. `sceneDocumentSchema` validates v2 only. `deserializeScene` stays parse → migrate → validate (decision 0003). The v1→v2 step validates with the v1 schema before it writes a v2 document.

Unchanged from v1: metadata, `settings.backgroundColor`, perspective cameras, `activeCameraId`, `rootIds`, `assetManifest`, mesh transform (radians, Euler XYZ), `visible`, `parentId`. No orthographic camera. No textures. No bloom (Milestone 4).

New:

- `materials`: record of `{ id, name, type: "standard", color, emissive, emissiveIntensity, roughness, metalness }`. Roughness and metalness are 0..1. Emissive intensity is finite and ≥ 0. Colors stay `#RRGGBB`.
- Mesh gains required `materialId`.
- `group`: `{ id, name, parentId, type: "group", transform, visible }`.
- Cylinder: `radiusTop`, `radiusBottom` (≥ 0), `height` (**> 0**, finite), `radialSegments` (integer ≥ 3), `heightSegments` (integer ≥ 1). Three.js `CylinderGeometry` in `three@0.187.0` puts height on Y (`vertex.y = -v * height + halfHeight`, radius in XZ).
- Torus: `radius` > 0, `tube` > 0, `radialSegments` (integer ≥ 3, around the tube), `tubularSegments` (integer ≥ 3, around the ring). Confirmed in `node_modules/.pnpm/three@0.187.0/.../TorusGeometry.js`: loop `j` / `radialSegments` drives `v` in `tube * cos(v)` and `tube * sin(v)`; loop `i` / `tubularSegments` drives `u` around the ring. `vertex.z` is only the tube thickness, so the ring stands in the XY plane until `rotation.x` is `π/2`.
- Directional light gains `position` and `target` (the direction is from position toward target). This matches the camera fields and replaces the hardcoded `(5, 10, 7)` in `LightingManager`.
- Point light: `color`, `intensity`, `position`, `distance` ≥ 0 (`0` means no limit, Three.js), `decay` ≥ 0.
- Spot light: point fields plus `target`, `angle` in radians (`0 < angle ≤ π/2`), `penumbra` 0..1.

v1→v2 migration, lossless:

- One material `material-default`, name `Default`, values equal to today’s `MaterialFactory`. Every mesh `materialId` is that id.
- Each directional light gets `position { x: 5, y: 10, z: 7 }` and `target { x: 0, y: 0, z: 0 }`.
- Copy every other field. Do not change `metadata.updatedAt`.
- Groups, cylinder, torus, point, and spot do not appear in v1, so they are not invented.
- Register the step on the default `SceneMigrationManager`.

Opening a migrated document does not set the dirty flag. The next download is schema 2.

**Zod / schema tests (M2.1, each with a failing fixture):**

- Every mesh `materialId` must reference an existing entry in `materials`.
- Ids must be **unique across** `objects`, `lights`, and `cameras` (no shared id between entity kinds).
- Material record ids must be unique within `materials`.
- Cylinder `height` must be **positive** (> 0).

### What the car file must become

Target: `examples/product-showcase/scene.v2-target.json` (owner-provided car scene with torus fixes). Migrate `examples/product-showcase/scene.v1-export.json` (real M1 export). Until both are in git, use `packages/schema/src/fixtures/scene-with-primitives.document.json` only for migration smoke tests (M2.1).

- `schemaVersion: 2`.
- A `materials` record and a `materialId` on every mesh. **Owner acceptance palette (final):**
  - **Platform:** color `#1b2030`, metalness `0.6`, roughness `0.35`.
  - **Car body and cabin:** color `#2a3150`, metalness `0.8`, roughness `0.25`.
  - **Wheels (shared material):** color `#0a0a0f`, metalness `0.1`, roughness `0.8`.
  - **Neon ring:** color `#176bff`, emissive `#176bff`, emissiveIntensity `2.5`, metalness `0`, roughness `0.4`. **Bloom is out of scope until Milestone 4.**
- The directional light, if the scene has one, gets `position` and `target`. v1 files that omit them receive the migration default above.
- Point lights get `position`, `distance`, and `decay`.
- Torus `rotation.x` is `π/2` (about `1.5707963267948966`), which the inspector shows as 90. The number `90` in the document would be 90 radians.
- `radialSegments` is the tube, `tubularSegments` is the ring.
- A platform cylinder stays Y-up. A wheel cylinder needs `rotation.x` or `rotation.z` of `±π/2` so the axle is horizontal. Confirm against the file when it is added.

Acceptance for that scene, once the file is valid v2: Studio opens it, the runtime harness renders it, download and open returns the same document. Materials must match the palette above (tests may assert exact floats and hex). Do not synthesize stand-in JSON and label it a Milestone 1 export.

### Commands

The executor is the only production caller of `applyDocumentEdit`. `applyDocumentReplace` stays for Open JSON, New scene, and autosave restore, and it clears history. Those three are not undo entries.

Required commands, all pure functions in `@motionforge/editor` over core mutators:

| Command | Payload |
| --- | --- |
| `addObject` | mesh, group, light, or camera |
| `deleteObject` | object subtree, or a light or camera. Refuse to delete the last camera. Deleting the active camera switches `activeCameraId` first, inside the same command. |
| `setTransform` | object id, before, after |
| `rename` | object, light, or camera |
| `groupObjects` | new group plus the previous parent of each member |
| `setMaterial` | assign `materialId`, or edit one material’s fields |
| `setCamera` | camera fields and/or `activeCameraId` |

Also required by hierarchy and the inspector, same executor: `setParent`, `setVisible`, `setGeometry`, `setLight`, `setBackground`.

Studio `HistoryStore` (Zustand) holds the pure history. It is not written into the scene document. Shortcuts: Cmd/Ctrl+Z, Shift+Cmd/Ctrl+Z.

Gizmo path today: `EditorTransformControls` → `handleTransformDragEnd` → `commitTransform` → `applyCommitTransformResult` → `applyDocumentEdit`. M2.8 replaces the last step with one `setTransform` command. `setGizmoPointerActive(false)` stays before the commit, because `SceneBridge` ignores document updates while that flag is true.

### Subtasks

Each one is done only with an implementation doc, real command output, and the manual check. Do not start the next feature subtask until the current one is verified.

#### M2.0 — Studio bridge baseline (before schema work)

- **Objective:** Trust Studio typecheck and document↔viewport sync before `SCHEMA_VERSION = 2`.
- **(a) KI-013:** `handleTransformDragEnd` receives the attached `Object3D`; failed commits revert via `applyLocalTransformToObject3D`. May already be done in `0014`; still verify.
- **(b) SceneBridge handle ownership:** plain TypeScript module (no React/WebGL in the owner), Node tests against a **real** `buildScene` handle:
  - installing the same handle twice does **not** dispose it;
  - installing a different handle disposes **only** the old one;
  - simulated StrictMode (mount → unmount → mount) ends with one live handle and no meshes lost;
  - after sequences of adds, removes, and transforms, document ids, `objectMap` ids, and meshes under the mounted scene root all match.
- **(c) `checkSync`:** compares document ids, `objectMap` keys, and **meshes reachable from the mounted scene root** (not ids alone).
- **(d) M1 verification honesty:** add a note to `implementations/0013-milestone-1-verification.md` that **studio `typecheck` was failing (KI-013)** when Milestone 1 was closed, and what fixed it (`0014`, `EditorTransformControls` `object3D`).
- **Files:** `apps/studio/src/viewport/` (`SceneBridge`, lifecycle/sync modules), `apps/studio/src/dev/check-sync.ts`, tests named in `0014`; `0013` doc edit only for (d).
- **Acceptance:** `pnpm --filter @motionforge/studio typecheck` exits 0; studio tests for lifecycle/sync/checkSync pass; criteria (b–c) covered by tests with recorded command output in the M2.0 implementation doc (may reference `0014` if unchanged).
- **Verify:** `pnpm --filter @motionforge/studio typecheck test`; manual smoke: add one primitive, visible on first add, no `already exists` throw.
- **Risk:** StrictMode vs dispose-on-cleanup; demand `frameloop` requires post-patch `invalidate`.
- **Depends on:** nothing. **First coding session:** M2.0 sign-off, then M2.1 in the same session only if M2.0 is already green.

#### M2.1 — Schema v2 and the v1→v2 migration

- **Objective:** the contract above, one default migration step, v1 documents still open.
- **Packages:** `@motionforge/schema`, `@motionforge/core`. Update `createEmptyScene`, factory geometry, and every test that assumes `schemaVersion === 1` or a mesh without `materialId`.
- **Acceptance:** v1 fixture migrates and validates as v2; ids, transforms, geometry, hierarchy, cameras, and light color/intensity are unchanged; directional pose is `(5, 10, 7)` toward the origin; one default material is attached; a document that is already v2 is not migrated twice; a newer `schemaVersion` still returns the “newer version of MotionForge” error; cylinder, torus, point, spot, and group validate; unknown keys still fail; **schema tests** for materialId references, cross-kind id uniqueness, material id uniqueness, and positive cylinder height (see contract above).
- **Verify:** `pnpm --filter @motionforge/schema --filter @motionforge/core test`, then `pnpm turbo run typecheck lint test`.
- **Risk:** shipping `SCHEMA_VERSION = 2` without the registered step breaks Open JSON. Keep both in the same session and the same change.
- **Depends on:** M2.0 so the turbo typecheck result is meaningful.
- **Combine:** with M2.2 in the same session if the example files are present.

#### M2.2 — Acceptance fixtures

- **Objective:** `scene.v1-export.json` migrates with nothing dropped. `scene.v2-target.json` is edited into the valid v2 car document described above.
- **Files:** `examples/product-showcase/`. Schema or core tests read them from disk.
- **Acceptance:** a test deserializes the real v1 export to v2 and compares the preserved fields. The car file fails the v1 schema, passes v2, and includes materials, directional pose, torus `rotation.x` of `π/2`, and the segment fields named as above.
- **Verify:** the new test command printed in the implementation doc.
- **Risk:** files absent at HEAD until owner commit is on branch (see Context). Do not invent a replacement export.
- **Depends on:** M2.1 and `git ls-files` listing both showcase JSON files.
- **Blocked until fixtures are verified in git.**

#### M2.3 — Runtime geometry and groups

- **Objective:** `GeometryFactory` builds cylinder and torus from the document fields. `ObjectFactory` / `SceneHandle` build a group and parent meshes under it. Replacing geometry disposes the previous geometry.
- **Package:** `@motionforge/runtime`.
- **Acceptance:** build tests for cylinder, torus (flat ring via document rotation), and a group with a child. `dispose` and `removeObject` release geometries. The shared default material is still not released on remove (materials land in M2.4).
- **Verify:** `pnpm --filter @motionforge/runtime test`. Manual car pass at M2.15.
- **Risk:** torus segment order. Lock it with a test comment that cites the Three.js loops, and a test that a flat ring’s document rotation is `π/2` on X.
- **Depends on:** M2.1.

#### M2.4 — Runtime materials

- **Objective:** meshes use the material named by `materialId`. Materials are tracked and reference-counted. The last user to release one disposes it. `SceneHandle.dispose` disposes all of them. Identical v1-migrated scenes still render with the default material values.
- **Package:** `@motionforge/runtime`. Patch API: `setObjectMaterial` / `updateMaterial` without rebuilding the scene graph.
- **Acceptance:** two meshes can share one material; editing it changes both; removing one does not dispose it; removing the last user does; dispose is idempotent.
- **Verify:** runtime tests, including a dispose spy.
- **Risk:** `replaceObject` currently always assigns `defaultMeshMaterial`. Missing a call site leaks the old behavior.
- **Depends on:** M2.1. Can share a session with M2.3.

#### M2.5 — Runtime lights

- **Objective:** point and spot lights, directional `position` and `target`, id on each light (`userData` or a map). Update a light in place. `DirectionalLight.target` / `SpotLight.target` world positions must match the document. Migration default must look like today’s `(5, 10, 7)`.
- **Package:** `@motionforge/runtime`.
- **Acceptance:** tests for add, update color/intensity/position/target, remove, and dispose. A v1-migrated directional light keeps the Milestone 1 pose.
- **Verify:** runtime tests.
- **Risk:** a target `Object3D` that is not updated leaves the light pointing at the origin. Any light edit today sets `sceneNeedsRebuild` (M2.6 removes that for light-only changes).
- **Depends on:** M2.1. Combine with M2.6.

#### M2.6 — Id patching for non-transform edits

- **Objective:** `SceneBridge` stops treating every non-transform operation as `setState` plus a full rebuild. `diff-scenes.ts` emits patch operations for name, visible, geometry, material, reparent, add, remove, and light field changes. Camera field changes update document-camera data without resetting the editor orbit camera (`editorCameraEpoch` stays a replace-document signal). Full rebuild remains for a true scene replace (Open, New, no shared object ids).
- **Files:** `apps/studio/src/viewport/scene-sync/`, `SceneBridge.tsx`, runtime patch methods from M2.3–M2.5.
- **Acceptance:** adding a cube, hiding it, editing geometry, editing a material, and moving a point light do not call `buildScene` again. A transform-only drag still uses `applyTransform`. Background color still updates the R3F root background.
- **Verify:** studio unit tests that spy on rebuild. Manual: add a cube, select it, confirm the gizmo stays attached after a visibility toggle.
- **Risk:** this is the fragile path. Decision 0001 required id patching; the bridge currently rebuilds whenever `operationsAreTransformOnly` is false (`SceneBridge.tsx`). A rebuild drops the gizmo’s `Object3D`. `rootIds` order alone produces no operation today; M2 reparent must change `parentId`, which is an operation. Sibling order beyond `rootIds` is unchanged this milestone.
- **Depends on:** M2.3, M2.4, M2.5.

#### M2.7 — Editor command package

- **Objective:** `@motionforge/editor` with the commands in the table, a history stack (undo, redo, future cleared on a new command), and transactions with coalescing.
- **Package:** new `packages/editor`, patterned on `packages/core` (tsconfig, eslint, vitest). Workspace dependency on schema and core only.
- **Acceptance:** unit tests for each command’s do/undo/redo; a 20-step slider transaction is one history entry; rollback restores the begin document, including `updatedAt`; delete undo restores the subtree and `rootIds`.
- **Verify:** `pnpm --filter @motionforge/editor test` and typecheck. Dependency check: editor does not import `react`, `three`, or `@motionforge/runtime`.
- **Risk:** `updatedAt` if undo re-enters `touchMetadata`.
- **Depends on:** M2.1. Parallel with M2.3–M2.6 until Studio wiring.

#### M2.8 — Studio executor and one gizmo undo entry

- **Objective:** toolbar add, and the gizmo commit, go through the executor. One completed gizmo drag is one history entry. Undo restores the pre-drag transform. No-change drags push nothing.
- **Files:** `scene-document-write.ts`, `create-primitive.ts`, `commit-transform.ts`, `transform-commit-guard.ts`, `EditorTransformControls.tsx`, new `stores/history-store.ts`.
- **Acceptance:** tests for undo of add and undo of one transform. During a drag, `setDocument` is not called. Open JSON and New still use `applyDocumentReplace` and clear history.
- **Verify:** studio tests. Manual: move, undo, redo; scale through zero (KI-010) with a clean console.
- **Risk:** committing while `isGizmoPointerActive()` is still true makes `SceneBridge` drop the update. Keep the current order (clear the flag, then commit).
- **Depends on:** M2.7. Gizmo undo is observable before the inspector exists.
- **Combine:** M2.7 and M2.8 in one session if the command set in that session is add, delete, and transform only. The other commands can be the same session or the next.

#### M2.9 — Hierarchy

- **Objective:** select (already shipped), rename, delete, group, reparent, show, hide. All through commands.
- **Files:** `HierarchyPanel.tsx`, `constants/ui.ts`, command calls.
- **Acceptance:** keyboard and pointer coverage in Testing Library; delete removes descendants; group parents the selection; hide sets `visible` false and the mesh stays (no rebuild, M2.6); undo restores each action.
- **Verify:** studio tests. Manual checklist: rename, delete, undo, group two objects, drag the group once, undo once (both the group move and, separately, the group action).
- **Risk:** grouping must be one command. Reparent plus a new group as two commands would be two undos.
- **Depends on:** M2.7, M2.8. Hide/show display depends on M2.6.

#### M2.10 — Selection model (lights and cameras)

- **Objective:** generalize selection to `{ kind: "object" | "light" | "camera", id }`. Hierarchy shows **Objects**, **Lights**, and **Cameras** sections. Editor-only **helper icons** for lights live outside the document scene graph (never serialized). Meshes stay document-backed; helpers are Studio-only for picking and gizmos.
- **Light position edits:** **inspector** fields (M2.12) are the source of truth for `position` / `target` in the document. When a point or spot light (or directional with position) is selected, the **translate gizmo** may attach to the editor helper representing that light’s position (same drag-end commit path as objects, via `setLight` / `setTransform` policy in M2.8—exact command choice in the M2.10 implementation doc). Target vectors edit in the inspector; optional helper for spot/directional target is out of scope unless cheap.
- **Files:** `selection-store`, `HierarchyPanel`, viewport pick routing, editor helper layer (Studio only).
- **Acceptance:** select a light from hierarchy or helper icon; inspector (when built) receives correct kind; helpers not present in downloaded JSON; object selection unchanged.
- **Verify:** studio tests for selection state and hierarchy sections.
- **Depends on:** M2.9 for hierarchy chrome; blocks **M2.11–M2.12** inspector work.

#### M2.11 — Inspector: transform and geometry

- **Objective:** right-hand panel for selected **objects** and **groups**: transform (degrees), geometry parameters (box, sphere, plane, cylinder, torus). Empty selection explains itself.
- **Files:** inspector components under `apps/studio/src/components/`, Tailwind only, `constants/ui.ts`.
- **Acceptance:** each control dispatches one command on commit; degrees round-trip does not rewrite untouched radians; geometry edits one undo entry.
- **Verify:** component tests. Manual: edit X degrees, undo; change cylinder height, undo.
- **Depends on:** M2.6, M2.7, M2.8, M2.10, M2.3.

#### M2.12 — Inspector: materials, lights, cameras, background

- **Objective:** material assignment and shared material fields; light and camera fields; scene **background** (replaces DEV `setBackground`).
- **Acceptance:** shared wheel material edits both meshes; spot `angle` shows degrees, stores radians; light position/target via inspector; slider transaction = one undo entry (post M2.6).
- **Verify:** component tests + manual shared-material and light position checklist.
- **Depends on:** M2.4, M2.5, M2.6, M2.7, M2.8, M2.10, M2.11.

#### M2.14 — Create the new primitives and lights

- **Objective:** toolbar actions for cylinder, torus, point light, and spot light, through `addObject`.
- **Files:** `ViewportToolbar.tsx`, core factory kinds, placement helpers (cylinder platform-style Y-up; torus created with `rotation.x = π/2` when the action is “ring”, or Y-up with a clear label — pick one in the implementation and test it).
- **Acceptance:** each button adds one object and one undo entry.
- **Verify:** toolbar tests. Manual: add each, see it, undo it.
- **Risk:** a second write path beside the executor.
- **Depends on:** M2.3, M2.5, M2.8.
- **Combine:** with M2.9 or M2.11.

#### M2.15 — Car showcase acceptance

- **Objective:** the valid v2 car document loads in Studio, `buildScene` succeeds in the runtime harness, and download → reload → Open JSON preserves it.
- **Files:** tests that read `scene.v2-target.json`. Harness already loads JSON; no new app.
- **Acceptance:** automated migrate/validate/build test plus the manual checklist below.
- **Verify:** package tests. Manual: Studio and harness (`pnpm --filter @motionforge/runtime harness:dev`, port from that package’s Vite config), same file, then save and open in Studio.
- **Risk:** fixture still invalid or missing.
- **Depends on:** M2.2, M2.3, M2.4, M2.5, M2.6, M2.14, and Open JSON on v2 (M2.1). Car materials must match the acceptance palette.

#### M2.13 — Autosave

- **Objective:** localStorage autosave after a committed command and after a successful replace. Startup load uses `deserializeScene`. Corrupt and quota failures follow the decision above.
- **Files:** `apps/studio/src/persistence/` (Studio only; editor and core do not touch `window`).
- **Acceptance:** unit tests with a mock storage. Manual: refresh restores the scene; a truncated payload shows an error and a default scene, and the bad payload is still in the quarantine key.
- **Verify:** those tests and the manual refresh.
- **Risk:** saving mid-transaction. Save on commit and on replace only.
- **Depends on:** M2.8. Not deferred: owner approved for M2.
- **Combine:** with M2.15’s manual pass when scheduling.

#### M2.16 — Remove the DEV hook

- **Objective:** delete `window.__motionforgeDev` (KI-008) after the UI covers `addPrimitive`, `removeObject`, `setBackground`, `select`, and `loadFixture` (Open JSON). `checkSync` stays a test helper or goes away with the hook.
- **Files:** `apps/studio/src/dev/`.
- **Acceptance:** production build still has zero `__motionforgeDev` matches; dev bundle no longer registers the hook; studio tests do not call it.
- **Verify:** `pnpm --filter @motionforge/studio build` and `grep -r __motionforgeDev apps/studio/dist apps/studio/src`.
- **Risk:** removing it before delete and background exist leaves no way to reach those operations.
- **Depends on:** M2.11, M2.12 (inspector + background).
- **Combine:** with M2.17.

#### M2.17 — Playwright smoke test

- **Objective:** replace the manual KI-004 loop. One Chromium project is enough.
- **Files:** `tests/e2e/`, root devDependency `@playwright/test@1.65.2` and `playwright@1.65.2`. Install only in that session; record lockfile. `playwright install chromium` in the same session.
- **Time-box gizmo drag:** spend a **bounded effort** (implementation doc records wall time, e.g. one session half-day cap) making translate-gizmo drag reliable in CI. If still flaky, **decision:** e2e covers **add, select, undo, download, reload, Open JSON**; **gizmo drag stays manual** (record in a short decision addendum linked from the M2.17 implementation doc). Do not block the milestone on perfect gizmo automation.
- **Acceptance:** spec passes locally against `pnpm --filter @motionforge/studio dev` on port 5173; no DEV hook; gizmo drag in spec only if reliable within the time-box.
- **Verify:** Playwright command output in implementation doc.
- **Risk:** WebGL hit targets. Prefer toolbar/hierarchy/file APIs over brittle canvas coordinates when the gizmo is manual-only.
- **Depends on:** M2.8, M2.9, M2.16.
- **Combine:** with M2.16.

### Order

```
M2.0 → M2.1 → M2.2 (when fixtures in git)
                 ├→ M2.3 → M2.4 → M2.6 → M2.10 → M2.11 → M2.12
                 ├→ M2.5 → M2.6
                 └→ M2.7 → M2.8 → M2.9 → M2.10
M2.6, M2.8, M2.14 → M2.15
M2.8 → M2.13 (autosave)
M2.11 and M2.12 → M2.16 → M2.17
```

Sessions that can be merged:

| Session | Subtasks |
| --- | --- |
| First | M2.0 sign-off, then M2.1. M2.2 when showcase files verify in git. |
| Runtime | M2.3 and M2.4. M2.5 with M2.6. |
| Commands | M2.7 and M2.8. Remaining commands if tests stay small. |
| UI | M2.9, M2.10, M2.11, M2.12. M2.14 toolbar can follow M2.11. |
| Acceptance | M2.15 and M2.13. |
| Browser | M2.16 and M2.17. |

M2.7 can run in parallel with M2.3–M2.5. Studio wiring waits for both.

### Manual checklist for the milestone (owner)

- Add cylinder, torus, point, and spot. Undo each.
- Drag translate, rotate, and scale. One undo each. Redo. Scale through zero: banner, object restored, console clean.
- Group two objects, transform the group, undo the transform, undo the group.
- Rename, hide, delete, undo.
- Inspector degrees match the gizmo. A material shared by two wheels changes both.
- Open the Milestone 1 export. It renders. Download is schema 2 and opens again.
- Open the car scene in Studio and in the runtime harness.
- Refresh: autosave restores. A corrupt autosave does not wipe the quarantine copy.
- `grep` of the production bundle finds no `__motionforgeDev`.

## Consequences

- Milestone 2 implementation proceeds per subtasks; schema contract changes only in M2.1+.
- KI-011: unblock M2.2 when showcase files appear in `git ls-files`.
- KI-012 → M2.6; KI-013 → M2.0(a); KI-004 → M2.17; KI-008 → M2.16; KI-009 → M2.13; KI-010 re-checked in M2.8.
- KI-002 → close when full `MASTER_PROMPT.md` is verified in git (see Context).
- `@playwright/test@1.65.2` installs in M2.17 only. shadcn not used. `idb` not proposed.
- Next coding session: read this file and `PROJECT_STATE.md`; start at M2.0 or M2.1 per checklist.

## Dependency research

Queried 2026-12-07 with npm `11.21.3` on Node `v26.14.0`. `dist-tags.latest` was used. Alpha, beta, rc, next, and canary tags were not selected. Nothing was installed.

`@playwright/test@1.65.2` engines `node: >=20` matches Node `v26.14.0`. No peer dependencies. It depends on `playwright@1.65.2` with an exact version. License Apache-2.0.

`shadcn@4.24.1` engines `node: >=20.18.1` matches. License MIT. It is a CLI. The official v4 app (`shadcn-ui/ui` `apps/v4/package.json`, fetched the same day) depends on Tailwind `^4.3.0` (our pin `4.3.5` satisfies that range), `radix-ui`, `class-variance-authority`, `lucide-react`, and `tw-animate-css`. That app’s `zod` range is `^3.25.76`, which does **not** match our `zod@4.6.7`. The CLI’s own dependency is `zod: ^4.2.0`, which `4.6.7` satisfies. We would not take the demo app’s Zod 3 line.

Peer check against pins already in the repo:

| Package | Peer | Our pin |
| --- | --- | --- |
| `radix-ui@1.8.3` | `react` / `react-dom` `^16.8 \|\| ^17 \|\| ^18 \|\| ^19 \|\| ^19.0.0-rc` | `19.3.1` / `19.3.1` |
| `lucide-react@1.88.0` | `react` `^16.5.1 \|\| ^17 \|\| ^18 \|\| ^19` | `19.3.1` |
| `@radix-ui/react-label@2.1.19`, `slider@1.6.3`, `slot@1.5.2` | same React 16–19 range | `19.3.1` |

`tailwind-merge@3.7.3` declares no peer dependency. `tw-animate-css@1.4.0` describes itself as a Tailwind CSS v4 replacement for `tailwindcss-animate` and declares no engines or peers. `idb@8.0.4` declares no engines or peers.

### Raw `npm view` output

```
npm view @playwright/test version dist-tags --json
{
  "version": "1.65.2",
  "dist-tags": {
    "rc": "1.18.0-rc1",
    "beta": "1.65.1-beta-1796146691000",
    "latest": "1.65.2",
    "next": "1.66.0-alpha-2026-12-06",
    "next-pending": "1.66.0-alpha-2026-12-07"
  }
}

npm view @playwright/test@1.65.2 engines license peerDependencies dependencies
engines = { node: '>=20' }
license = 'Apache-2.0'
dependencies = { playwright: '1.65.2' }

npm view playwright@1.65.2 engines license peerDependencies dependencies
engines = { node: '>=20' }
license = 'Apache-2.0'
dependencies = { 'playwright-core': '1.65.2' }

npm view shadcn version dist-tags --json
{
  "version": "4.24.1",
  "dist-tags": {
    "canary": "4.2.0-canary.0",
    "rc": "0.0.0-rc-20261007105214",
    "beta": "0.0.0-beta-20261018062605",
    "latest": "4.24.1"
  }
}

npm view shadcn@4.24.1 engines license version
engines = { node: '>=20.18.1' }
license = 'MIT'
version = '4.24.1'

npm view class-variance-authority version dist-tags --json
{ "version": "0.7.1", "dist-tags": { "latest": "0.7.1", "canary": "0.7.1-canary.2" } }

npm view class-variance-authority@0.7.1 --json name version license engines peerDependencies dependencies
{
  "name": "class-variance-authority",
  "version": "0.7.1",
  "license": "Apache-2.0",
  "dependencies": { "clsx": "^2.1.1" }
}

npm view clsx version dist-tags --json
{ "version": "2.1.1", "dist-tags": { "next": "2.0.0-next.0", "latest": "2.1.1" } }

npm view clsx@2.1.1 engines license
engines = { node: '>=6' }
license = 'MIT'

npm view tailwind-merge@3.7.3 --json name version license engines peerDependencies dependencies description sideEffects
{
  "name": "tailwind-merge",
  "version": "3.7.3",
  "license": "MIT",
  "description": "Merge Tailwind CSS classes without style conflicts",
  "sideEffects": false
}

npm view lucide-react@1.88.0 license peerDependencies
license = 'ISC'
peerDependencies = {
  react: '^16.5.1 || ^17.0.0 || ^18.0.0 || ^19.0.0',
  '@types/react': '*'
}

npm view radix-ui@1.8.3 --json name version license sideEffects peerDependencies
{
  "name": "radix-ui",
  "version": "1.8.3",
  "license": "MIT",
  "sideEffects": false,
  "peerDependencies": {
    "react": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc",
    "react-dom": "^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc",
    "@types/react": "*",
    "@types/react-dom": "*"
  }
}

npm view idb@8.0.4 --json name version license engines peerDependencies dependencies description types
{
  "name": "idb",
  "version": "8.0.4",
  "license": "ISC",
  "description": "A small wrapper that makes IndexedDB usable",
  "types": "./build/index.d.ts"
}

npm view tw-animate-css@1.4.0 --json name version license engines peerDependencies description
{
  "name": "tw-animate-css",
  "version": "1.4.0",
  "license": "MIT",
  "description": "TailwindCSS v4.0 compatible replacement for `tailwindcss-animate`."
}

npm view @radix-ui/react-slot@1.5.2 license peerDependencies
license = 'MIT'
peerDependencies = {
  react: '^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc',
  '@types/react': '*'
}

npm view @radix-ui/react-label@2.1.19 license peerDependencies
license = 'MIT'
peerDependencies = {
  react: '^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc',
  'react-dom': '^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc',
  '@types/react': '*',
  '@types/react-dom': '*'
}

npm view @radix-ui/react-slider@1.6.3 license peerDependencies
license = 'MIT'
peerDependencies = {
  react: '^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc',
  'react-dom': '^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc',
  '@types/react': '*',
  '@types/react-dom': '*'
}
```

`npm view radix-ui@1.8.3 dependencies` (2026-12-07) lists the full primitive set, each version-pinned inside that package: `@radix-ui/utils@0.0.4`, `react-form@0.3.2`, `react-menu@2.2.3`, `react-slot@1.5.2`, `react-tabs@1.2.3`, `react-arrow@1.1.19`, `react-label@2.1.19`, `react-toast@1.3.3`, `react-avatar@1.3.3`, `react-dialog@1.3.3`, `react-popper@1.4.2`, `react-portal@1.2.2`, `react-select@2.4.3`, `react-slider@1.6.3`, `react-switch@1.4.3`, `react-toggle@1.2.3`, `react-context@1.3.1`, `react-menubar@1.2.3`, `react-popover@1.3.3`, `react-toolbar@1.2.3`, `react-tooltip@1.4.3`, `react-checkbox@1.4.3`, `react-presence@1.1.12`, `react-progress@1.2.3`, `react-use-size@1.1.6`, `react-accordion@1.3.3`, `react-direction@1.2.1`, `react-primitive@2.2.2`, `react-separator@1.2.2`, `react-collection@1.2.2`, `react-hover-card@1.2.3`, `react-collapsible@1.2.3`, `react-focus-scope@1.3.3`, `react-radio-group@1.5.3`, `react-scroll-area@1.4.2`, `react-alert-dialog@1.2.3`, `react-aspect-ratio@1.2.2`, `react-compose-refs@1.1.6`, `react-context-menu@2.4.3`, `react-focus-guards@1.2.1`, `react-roving-focus@1.2.3`, `react-toggle-group@1.2.3`, `react-dropdown-menu@2.2.3`, `react-accessible-icon@1.2.2`, `react-navigation-menu@1.4.3`, `react-use-is-hydrated@0.1.4`, `react-visually-hidden@1.2.15`, `react-use-callback-ref@1.1.6`, `react-use-effect-event@0.0.6`, `react-dismissable-layer@1.2.3`, `react-use-layout-effect@1.1.5`, `react-use-escape-keydown@1.1.7`, `react-password-toggle-field@0.2.3`, `react-use-controllable-state@1.3.2`, `react-one-time-password-field@0.2.3`. Dist-tags checked the same day. `latest` was used. `@playwright/test` `next` is `1.66.0-alpha-2026-12-06` and was not selected.
