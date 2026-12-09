# MotionForge 3D

A **self-hosted**, browser-based 3D editor and runtime for building interactive scenes you own end to end: versioned JSON documents, local assets, and packages you can embed on any site—without relying on a third-party 3D platform.

| Product | Role |
| -------- | ----- |
| **MotionForge Studio** (`apps/studio`) | Visual editor: hierarchy, viewport, inspector, timeline, interactions preview, save/load, export |
| **MotionForge Runtime** (`packages/runtime`) | Standalone engine: builds Three.js scenes from documents, animations, interactions, physics, post-processing |
| **MotionForge React** (`packages/react`) | `MotionCanvas` / `MotionForgeScene` for embedding scenes in React apps |
| **MotionForge Exporter** (`packages/exporter`) | Bundles scenes into standalone web folders or zips (Studio UI + CLI) |

**Current status:** Milestones **1–5** are implemented in code (see `docs/ai/PROJECT_STATE.md`). Backend, effects library, and AI are **not** in this repo yet.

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

Not available yet: cloud projects, auth, hosted publishing, GLB import UI, full effects library, AI assistant.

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