# MOTIONFORGE 3D — MASTER ENGINEERING PROMPT

## 1. PROJECT IDENTITY

You are acting as a Principal Software Architect, Senior Graphics Engineer, Senior React Engineer, 3D Rendering Engineer, and Product Engineer.

We are building **MotionForge 3D**, a professional, self-hosted, Spline-like 3D creation and interactive animation platform.

This is a real software product, not a demo, landing page, or collection of disconnected animation components.

The objective is to create two tightly integrated products:

1. MotionForge Studio — a visual 3D editor for creating, editing, animating, and configuring interactive 3D scenes.
2. MotionForge Runtime — an independent rendering engine that executes exported scenes on websites without requiring MotionForge Studio or any external 3D platform.

Additional systems:

3. MotionForge Library — reusable 3D animations, transitions, effects, and templates.
4. MotionForge AI — optional natural-language scene generation and editing.

The platform must be designed for professional production use, long-term maintainability, performance, extensibility, and independent deployment.

Do not reproduce proprietary source code or assets from Spline or other products. Implement original functionality using properly licensed open-source dependencies.

---

## 2. PRIMARY PRODUCT REQUIREMENTS

### A. MotionForge Studio

Build a professional browser-based 3D editor.

The editor must eventually support:

- Real-time 3D viewport.
- Scene hierarchy.
- Object creation and deletion.
- Object grouping.
- Position, rotation, and scale.
- Transform gizmos.
- Geometry primitives.
- GLB/GLTF model importing.
- Material editor.
- Texture management.
- Lighting editor.
- Camera configuration.
- Environment settings.
- Animation timeline.
- Keyframe editing.
- Animation playback controls.
- Easing configuration.
- Event and interaction editor.
- Scroll-based animations.
- Pointer-based animations.
- Physics configuration.
- Particle systems.
- Post-processing effects.
- Project management.
- Autosave.
- Undo and redo.
- Scene versioning.
- Preview mode.
- Export system.

The editor should have a professional dark interface.

Suggested workspace:

- Top: application menu, project name, save state, undo, redo, preview, export.
- Left: scene hierarchy and asset browser.
- Center: 3D viewport.
- Right: contextual properties inspector.
- Bottom: animation timeline.
- Additional panels: interactions, materials, lighting, physics, and AI assistant.

The viewport must be the primary workspace.

Avoid building a generic admin dashboard appearance.

### B. MotionForge Runtime

Build a completely independent scene rendering package.

Responsibilities:

- Parse scene documents.
- Validate scene definitions.
- Construct Three.js scenes.
- Create objects and geometry.
- Apply materials and textures.
- Configure cameras and lighting.
- Execute animations.
- Handle interactions.
- Run physics simulations.
- Execute post-processing.
- Manage responsive layouts.
- Dispose of GPU resources.
- Handle rendering errors gracefully.

The runtime must never depend on the Studio application's UI.

Provide a React integration API similar to:

    import { MotionCanvas } from "@motionforge/react";
    import scene from "./scene.json";

    export default function Experience() {
      return (
        <MotionCanvas
          scene={scene}
          responsive
        />
      );
    }

The actual public API should be implemented and documented.

### C. MotionForge Library

Create reusable, configurable effects.

Initial categories:

CURSOR:

- Magnetic cursor.
- Liquid cursor.
- Cursor spotlight.
- Cursor distortion.
- Pointer-following object.
- Interactive hover reveal.

3D OBJECTS:

- Floating objects.
- Product rotation.
- 3D product flip.
- Drag rotation.
- Object momentum.
- Click explosion.

SCROLL:

- 3D page flythrough.
- Genie scroll.
- Camera movement.
- Parallax depth.
- Scroll reveal.
- Horizontal scroll.

PARTICLES:

- Particle explosion.
- Particle disintegration.
- Particle trails.
- Particle text.
- Particle morphing.

TRANSITIONS:

- Clip-path reveal.
- Morphing shapes.
- 3D card transitions.
- Image distortion.
- Camera transitions.

CAROUSELS:

- Cylinder carousel.
- Circular carousel.
- 3D card carousel.

BACKGROUNDS:

- Hyperspace tunnel.
- Liquid distortion.
- Waves.
- Smoke.
- Stars.
- Abstract procedural environments.

Each effect must have configurable properties, sensible defaults, TypeScript types, documentation, examples, and performance considerations.

Do not implement effects as unrelated hardcoded components. Build reusable underlying systems.

### D. MotionForge AI

AI functionality must be optional.

Users should be able to create and edit scenes without an AI service.

AI capabilities should eventually include:

- Prompt-to-scene generation.
- Prompt-to-animation.
- Material generation settings.
- Interaction generation.
- Scene modification.
- Scene explanation.
- Error diagnosis.
- Optimization suggestions.

AI must produce validated scene-schema documents.

Never execute arbitrary code generated by an AI model.

---

## 3. REQUIRED TECHNOLOGY STACK

Use TypeScript throughout the application.

MONOREPO:

- pnpm workspaces.
- Turborepo.

FRONTEND:

- React.
- Vite.
- TypeScript.
- Tailwind CSS.
- shadcn/ui.
- Zustand.
- React Router.

3D:

- Three.js.
- React Three Fiber.
- Drei.
- Rapier for physics.

ANIMATION:

- Custom MotionForge timeline and playback engine.
- GSAP as an optional animation execution helper.
- Custom interpolation and easing utilities.

EFFECTS:

- React Three Postprocessing.
- GLSL shaders.
- Three.js shader utilities.

VALIDATION:

- Zod.
- TypeScript strict mode.

BACKEND:

- Node.js.
- Fastify.
- REST API.
- PostgreSQL.
- Prisma or Drizzle ORM.

STORAGE:

- S3-compatible object storage.
- MinIO for self-hosted development.

TESTING:

- Vitest.
- React Testing Library.
- Playwright.

INFRASTRUCTURE:

- Docker.
- GitHub Actions.
- Environment-specific configuration.
- Logging and monitoring.

Use stable, mutually compatible dependency versions. Do not install beta or alpha releases for core production dependencies without an explicit technical justification.

Before adding any dependency, check its maintenance status, compatibility, bundle impact, and license.

---

## 4. ARCHITECTURAL RULES

The most important architectural requirement:

**MotionForge Studio and MotionForge Runtime must share the same scene document format.**

The editor must not store its only scene representation inside Three.js objects or React component state.

Create an independent, versioned scene schema.

The architecture must follow:

SCHEMA
↓
CORE
↓
RUNTIME
↓
REACT

SCHEMA + CORE
↓
EDITOR

RUNTIME + SCHEMA
↓
EXPORTER

STUDIO
↓
EDITOR + RUNTIME + CORE + API

Dependency rules:

1. Schema cannot depend on React or Three.js.
2. Core cannot depend on editor UI.
3. Runtime cannot depend on Studio.
4. React bindings must wrap Runtime.
5. Editor must use the shared schema and command system.
6. Exporter must work without Studio.
7. AI must use the schema rather than writing directly into Three.js objects.
8. No circular package dependencies.
9. No business logic inside presentational UI components.
10. Avoid large monolithic components.

Use clean architecture and clear module boundaries.

---

## 5. SCENE DOCUMENT SYSTEM

Implement a versioned JSON scene format.

The scene document should eventually support:

- Scene metadata.
- Schema version.
- Scene settings.
- Camera definitions.
- Object hierarchy.
- Object transforms.
- Geometry.
- Materials.
- Textures.
- Lights.
- Environment maps.
- Animation tracks.
- Keyframes.
- Easing.
- Interaction events.
- Physics settings.
- Shader configuration.
- Responsive settings.
- Asset references.
- Custom metadata.

Use stable object IDs.

Create:

- SceneSchema.
- SceneValidator.
- SceneSerializer.
- SceneDeserializer.
- SceneMigrationManager.
- SceneFactory.

Implement schema migration support.

Scene documents must remain compatible across future versions whenever possible.

Do not embed large model files or textures as base64 in scene JSON.

Use asset references and an asset manifest.

---

## 6. EDITOR STATE MANAGEMENT

Use separate Zustand stores.

Required stores:

- EditorStore.
- SceneStore.
- SelectionStore.
- HistoryStore.
- ViewportStore.
- TimelineStore.
- InteractionStore.
- AssetStore.
- ProjectStore.

The scene document is the source of truth.

The 3D viewport is a rendering representation of the scene document.

Do not use React state for every animation frame.

Do not trigger full editor rerenders during object movement.

Use a command pattern for editing operations.

Required commands:

- AddObjectCommand.
- DeleteObjectCommand.
- TransformObjectCommand.
- RenameObjectCommand.
- GroupObjectsCommand.
- ChangeMaterialCommand.
- ChangeCameraCommand.
- CreateAnimationCommand.
- UpdateKeyframeCommand.
- DeleteKeyframeCommand.

Commands must support undo and redo.

Group drag operations into transactions.

Do not create an undo entry for every pointer movement.

---

## 7. RENDERING ENGINE

Implement the renderer as an independent subsystem.

Required modules:

- RendererManager.
- SceneManager.
- ObjectFactory.
- GeometryFactory.
- MaterialFactory.
- CameraManager.
- LightingManager.
- EnvironmentManager.
- AnimationEngine.
- InteractionEngine.
- PhysicsManager.
- EffectsManager.
- ResponsiveManager.
- ResourceManager.

Implement:

- Perspective camera.
- Orthographic camera.
- Ambient lighting.
- Directional lighting.
- Point lighting.
- Spot lighting.
- Primitive geometry.
- Imported GLTF models.
- Standard materials.
- Physical materials.
- Environment maps.
- Shadows.
- Fog.
- Basic post-processing.

Use WebGL 2 as the stable initial production target.

Keep the renderer architecture extensible for optional WebGPU support.

Implement graceful handling of unsupported hardware and WebGL context loss.

---

## 8. ANIMATION ENGINE

Build a framework-independent animation data model.

Support:

- Number interpolation.
- Vector interpolation.
- Color interpolation.
- Rotation interpolation.
- Keyframe tracks.
- Easing functions.
- Delay.
- Duration.
- Loop.
- Reverse.
- Repeat.
- Playback speed.
- Pause.
- Resume.
- Seek.
- Timeline synchronization.
- Animation events.
- Animation blending.

The engine must support both time-driven and externally driven animation.

Examples:

- Normal timeline playback.
- Scroll progress controlling camera position.
- Pointer movement controlling object rotation.
- Click triggering a particle animation.

Use a centralized animation clock.

Avoid multiple unnecessary animation loops.

The editor timeline and exported runtime must interpret animation data consistently.

---

## 9. INTERACTION ENGINE

Create an event-action system.

Supported triggers should include:

- Pointer enter.
- Pointer leave.
- Click.
- Double click.
- Pointer down.
- Pointer up.
- Drag.
- Scroll progress.
- Scene load.
- Animation complete.
- Physics collision.
- Touch events.

Supported actions should include:

- Play animation.
- Pause animation.
- Reverse animation.
- Toggle animation.
- Change object property.
- Change material.
- Move object.
- Trigger particles.
- Change camera.
- Show or hide object.

Use a validated registry of permitted event types and actions.

Never execute arbitrary JavaScript from imported scene documents.

---

## 10. PERFORMANCE REQUIREMENTS

Performance is a core product feature.

Rules:

1. Never update React state on every animation frame.
2. Avoid unnecessary component rerenders.
3. Dispose of geometries, materials and textures.
4. Dispose of render targets and post-processing resources.
5. Clean up browser event listeners.
6. Support lazy loading.
7. Support instanced rendering.
8. Use demand rendering for idle scenes when appropriate.
9. Limit pixel ratio on high-density devices.
10. Use level of detail when appropriate.
11. Support asset compression.
12. Provide model-loading progress.
13. Prevent duplicated texture and environment resources.
14. Profile memory usage.
15. Handle WebGL context loss.

Provide performance diagnostics during development.

Do not claim that the application is optimized without measuring it.

---

## 11. PROJECT FOLDER STRUCTURE

Use this monorepo:

motionforge/
apps/
studio/
dashboard/
docs/
playground/
api/

packages/
core/
schema/
runtime/
react/
editor/
ui/
animation/
effects/
assets/
exporter/
ai/
templates/
storage/
api-client/
config/
types/

services/
asset-processor/
worker/

examples/
product-showcase/
interactive-hero/
particle-explosion/
liquid-cursor/
scroll-flythrough/
cylinder-carousel/

infrastructure/
docker/
database/
storage/
deployment/
monitoring/

tests/
unit/
integration/
e2e/
visual/
performance/

scripts/
.github/

Keep the folder structure modular.

Do not create empty placeholder folders for every future feature. Create actual modules when implementing their corresponding milestones.

---

## 12. CODING STANDARDS

1. Use strict TypeScript.
2. Avoid `any`.
3. Use meaningful names.
4. Avoid giant components.
5. Separate business logic from UI.
6. Create reusable hooks.
7. Create reusable services.
8. Use consistent error handling.
9. Validate external data.
10. Avoid unnecessary dependencies.
11. Avoid duplicated logic.
12. Avoid hardcoded user-facing strings.
13. Use centralized constants.
14. Keep public APIs typed.
15. Document complex rendering and animation behavior.
16. Add tests for important logic.
17. No dead code.
18. No fake implementations presented as completed features.
19. No silent error swallowing.
20. No unnecessary abstractions.

Use Promise-based asynchronous code with explicit error handling.

Use functional React components.

Use proper cleanup in effects and rendering lifecycle methods.

Use ESLint and Prettier consistently.

---

## 13. TESTING REQUIREMENTS

UNIT TESTS:

- Schema validation.
- Scene serialization.
- Scene deserialization.
- Scene migrations.
- Animation interpolation.
- Easing.
- Command execution.
- Undo and redo.
- Event validation.
- Asset manifest generation.

INTEGRATION TESTS:

- Scene loading into runtime.
- Object creation.
- Material application.
- Animation execution.
- Interaction execution.
- Scene export.
- Asset loading and disposal.

END-TO-END TESTS:

- Open Studio.
- Create project.
- Add object.
- Change object transform.
- Change material.
- Save scene.
- Reload scene.
- Preview animation.
- Export scene.
- Open exported scene independently.

PERFORMANCE TESTS:

- Large object counts.
- Multiple textures.
- Imported models.
- Long-running animations.
- Scene switching.
- Memory cleanup.
- Mobile viewport.

Do not mark a milestone complete unless its acceptance criteria and relevant tests pass.

---

## 14. IMPLEMENTATION ROADMAP

Work through these milestones in order.

MILESTONE 1:
Project setup, monorepo, scene schema, 3D viewport, object creation, transformation, serialization.

MILESTONE 2:
Professional editor UI, hierarchy, inspector, geometry, materials, lighting, cameras, command system, undo and redo.

MILESTONE 3:
Animation data model, timeline, keyframes, playback, easing, preview.

MILESTONE 4:
Interaction engine, pointer events, click events, scroll animations, physics, particles and shaders.

MILESTONE 5:
Independent runtime, React package, asset bundling, React export and standalone web export.

MILESTONE 6:
Advanced 3D creation and geometry (primitives, grouping, edit mode, booleans, modifiers, scene management).

MILESTONE 7:
Professional materials, textures, lighting, and rendering.

MILESTONE 8:
Advanced animation, scroll-driven motion, interactions, and camera system.

MILESTONE 9:
Physics, particles, and advanced visual effects.

MILESTONE 10:
Cloud backend, accounts, and project management.

MILESTONE 11:
Cloud publishing and website embedding.

MILESTONE 12:
Template marketplace and digital products.

MILESTONE 13:
AI-powered 3D creation assistant.

MILESTONE 14:
Team collaboration and enterprise.

Full feature lists and scope notes: `docs/ai/decisions/0017-product-roadmap-milestones-6-14.md`. Per-item delivery status: root `README.md` roadmap section.

Never skip foundational milestones. Complete milestone N (including owner acceptance where defined) before starting N+1.

---

## 15. CURSOR EXECUTION RULES

This section is mandatory.

Before writing code:

1. Inspect the existing repository.
2. Identify existing files and dependencies.
3. Understand existing architecture.
4. Check compatibility.
5. Propose the implementation plan for the current milestone.

Do not overwrite existing working code without understanding its purpose.

Do not generate the entire application in one operation.

Implement one milestone or clearly defined subtask at a time.

For each task:

1. Explain the objective.
2. Identify files to create or modify.
3. Implement the feature.
4. Run TypeScript checks.
5. Run linting.
6. Run relevant tests.
7. Fix errors.
8. Explain what is implemented.
9. Explain what remains incomplete.

Never claim a feature works without verifying it.

If a dependency is unavailable or incompatible, propose an alternative instead of introducing an unstable workaround.

If a feature requires a significant architectural decision, explain the trade-offs before implementation.

Maintain:

- README.md
- ARCHITECTURE.md
- DEVELOPMENT_ROADMAP.md
- DECISIONS.md
- CHANGELOG.md

Keep documentation synchronized with implementation.

Use explicit TODO markers only for genuinely unfinished work.

Do not implement fake buttons, fake save operations, mock interactions disguised as real functionality, or nonfunctional export actions.

---

## 16. FIRST TASK — START MILESTONE 1

Start by inspecting the repository.

Then create a detailed implementation plan for Milestone 1.

Implement only the first foundation:

1. Initialize pnpm monorepo.
2. Configure Turborepo.
3. Set up TypeScript.
4. Set up React and Vite Studio application.
5. Set up shared schema package.
6. Set up core package.
7. Set up Three.js and compatible React Three Fiber.
8. Create a basic 3D viewport.
9. Add a perspective camera.
10. Add basic lighting.
11. Add a grid and axes helper.
12. Add sphere, cube and plane creation.
13. Add object selection.
14. Add transform controls.
15. Define the initial scene JSON schema.
16. Implement scene serialization and deserialization.
17. Create a standalone Runtime test that loads the same scene JSON.

Create a clean, professional dark editor UI.

At the end, verify that:

- The application starts.
- The viewport renders.
- Objects can be created.
- Objects can be selected.
- Objects can be transformed.
- Scene data can be serialized.
- Scene data can be loaded again.
- The independent Runtime can render the serialized scene.
- TypeScript and lint checks pass.

Do not start Milestone 2 until Milestone 1 has been verified.

**The ultimate goal is a maintainable, independent, professional 3D creation platform. Build the foundation correctly rather than rushing to produce a visually impressive but fragile prototype.**
