# 0002 – Scene schema v1 (M1.4–M1.5)

Date: 2026-12-07
Milestone / task: M1 – steps 4–5
Status: complete

## Objective

Define the version-1 scene JSON contract in `@motionforge/schema` with Zod 4 strict validation, cross-reference checks, shared fixtures, and Vitest coverage. No React or Three.js in this package.

## What was implemented

- Flat `objects` map with `parentId` and `rootIds`; perspective cameras; ambient/directional lights; asset manifest shape (empty in fixtures).
- Mesh primitives: box, sphere, plane (discriminated geometry).
- `validateSceneDocument` (Zod + cross-ref errors with paths) and `createEmptyScene`.
- Package ESLint `no-restricted-imports` for `react`, `three`, `@react-three/*`.
- Fixture `scene-with-primitives.document.json` exported via `@motionforge/schema/fixtures`.
- Studio fix: `@react-three/fiber` and `@react-three/drei` moved to `dependencies`.

## Files created or modified

- `packages/schema/src/primitives.ts` — finite numbers, hex, transforms, rotation comment (radians, Euler XYZ)
- `packages/schema/src/scene-schema.ts` — Zod schemas and inferred types
- `packages/schema/src/cross-ref.ts` — ID, parent, root, cycle, camera checks
- `packages/schema/src/validate.ts`, `create-empty-scene.ts`, `index.ts`
- `packages/schema/src/fixtures/*`, `src/__tests__/scene-schema.test.ts`
- `packages/schema/eslint.config.js`, `vitest.config.ts`, `package.json`, `tsconfig.json`
- `apps/studio/package.json` — R3F deps classification
- `docs/ai/decisions/0002-scene-document-flat-structure-and-rotation.md`

## How it works (key design, data flow)

1. `sceneDocumentSchema.safeParse` enforces strict objects, finite numbers, hex colors, discriminated unions.
2. `collectCrossReferenceIssues` validates graph integrity (parents, roots, cycles, camera id, duplicate logical ids).
3. Consumers call `validateSceneDocument(unknown)` before trusting JSON.

## Public APIs / types added

- `sceneDocumentSchema`, `SCHEMA_VERSION`, `SceneDocument`, mesh/camera/light types
- `validateSceneDocument`, `createEmptyScene`
- `sceneWithPrimitivesFixture` from `@motionforge/schema/fixtures`

## Dependencies added (exact versions)

None beyond existing `zod@4.6.7` and `vitest@5.1.2`.

## Verification (real results)

- **pnpm install** (studio dep fix): exit 0, no peer warnings.
- **pnpm --filter @motionforge/schema typecheck:** exit 0
- **pnpm --filter @motionforge/schema lint:** exit 0
- **pnpm --filter @motionforge/schema test:** 14 passed
- **pnpm turbo run typecheck lint test:** 12 successful, 12 total
- **Restricted import probe:** temporary `import "three"` in schema triggered  
  `'three' import is restricted` (lint exit 1); file removed.

## Incomplete / TODO

- M1.6 core serializer not started.
- `group` object type deferred (decision 0002).

## Related docs (decisions, earlier implementations)

- `decisions/0001-milestone-1-plan.md`, `decisions/0002-scene-document-flat-structure-and-rotation.md`
- `implementations/0001-monorepo-tooling.md`

## Supersedes (if any)

(none)