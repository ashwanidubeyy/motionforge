# 0017 – Product roadmap (Milestones 6–14)

Date: 2026-12-09
Status: **accepted** (planning; supersedes `MASTER_PROMPT.md` §14 milestones 6–8 numbering and scope)

## Context

Milestones **1–5** delivered the editor foundation, animation, interactions/physics baseline, and standalone export (`PROJECT_STATE.md`). The product direction below extends MotionForge into advanced in-editor 3D creation, professional look development, richer animation/interaction, effects, cloud platform, publishing, marketplace, AI, and enterprise collaboration.

**Scope note (Milestone 6):** Lightweight mesh modeling inside the browser—not a Blender or parametric CAD replacement.

**Implementation note (Milestone 9):** Prioritize Rapier rigid-body physics and GPU-friendly particles; defer expensive cloth/fluid until later.

Per-item delivery status lives in root `README.md` (updated with this decision). Work still proceeds **one subtask at a time** with verification recorded in `implementations/`.

## Supersedes

| Prior `MASTER_PROMPT.md` §14 | New home |
| --- | --- |
| Milestone 6 – Backend, auth, PostgreSQL, publishing | **Milestone 10** (backend/accounts) + **11** (cloud publishing) |
| Milestone 7 – Effect library, templates, AI | **Milestone 7** (materials/lighting), **8–9** (animation/effects), **12** (marketplace), **13** (AI) |
| Milestone 8 – Performance, security, production | Ongoing quality bars + hosting/CDN in **11**; **14** enterprise/self-host |

---

## Milestone 6 – Advanced 3D Creation & Geometry

**Priority:** High  
**Goal:** Turn the primitive-based editor into a more capable visual 3D creation tool.  
**Expected result:** Users can create and customize moderately complex 3D objects in MotionForge without relying entirely on imported GLB models.

### A. Object creation

1. Cube, sphere, cylinder, cone, torus, plane, and capsule.
2. Custom primitive creation.
3. Duplicate objects.
4. Object grouping and ungrouping.
5. Parent-child object relationships.
6. Object alignment and distribution.
7. Snap to grid.
8. Snap to other objects.
9. Pivot point controls.
10. Local and world transform modes.

### B. Geometry editing

11. Edit Mode for mesh objects.
12. Vertex selection.
13. Edge selection.
14. Face selection.
15. Move, rotate, and scale selected geometry.
16. Extrude faces.
17. Inset faces.
18. Bevel edges.
19. Loop cuts.
20. Subdivision surface modifier.
21. Merge vertices.
22. Delete selected geometry.
23. Mesh smoothing and normals.

### C. Boolean operations

24. Boolean Union.
25. Boolean Difference.
26. Boolean Intersection.
27. Apply and undo Boolean operations.
28. Support multiple Boolean operands.

### D. Object modifiers

29. Bevel modifier.
30. Subdivision modifier.
31. Mirror modifier.
32. Solidify modifier.
33. Array modifier.
34. Modifier ordering and controls.

### E. Scene management

35. Improved hierarchy.
36. Object collections.
37. Multi-object selection.
38. Lock and hide objects.
39. Object visibility controls.
40. Improved transform gizmos.

---

## Milestone 7 – Professional Materials, Textures & Lighting

**Goal:** Make scenes look professional, realistic, and visually appealing.  
**Expected result:** Realistic product showcases (watches, phones, shoes, cars, furniture, etc.).

### A. Materials

1. PBR material system.
2. Base color.
3. Metallic.
4. Roughness.
5. Opacity and transparency.
6. Emissive materials.
7. Normal maps.
8. Bump maps.
9. Displacement maps.
10. Clearcoat.
11. Transmission and glass materials.
12. Material presets.

### B. Texture management

13. Upload image textures.
14. Drag-and-drop texture assignment.
15. Texture mapping.
16. UV controls.
17. Texture repeat and offset.
18. Texture rotation.
19. Texture preview.
20. Shared material library.

### C. Lighting

21. Directional lights.
22. Point lights.
23. Spotlights.
24. Area lights.
25. Ambient lighting.
26. HDRI environment lighting.
27. Environment maps.
28. Realistic reflections.
29. Shadow controls.
30. Shadow softness.
31. Light intensity and color controls.

### D. Rendering

32. Improved tone mapping.
33. Ambient occlusion.
34. Bloom.
35. Depth of field.
36. Color grading.
37. Anti-aliasing.
38. Performance and quality settings.

---

## Milestone 8 – Advanced Animation & Interaction System

**Goal:** Powerful animation platform for interactive websites.  
**Expected result:** Premium scroll-driven product sites without custom Three.js code.

### A. Timeline improvements

1. Drag-and-drop keyframes.
2. Multiple animation tracks.
3. Animation layers.
4. Animation blending.
5. Loop and repeat animations.
6. Reverse playback.
7. Playback speed control.
8. Animation markers.
9. Timeline zoom.
10. Timeline snapping.
11. Copy and paste keyframes.
12. Animation presets.

### B. Advanced animation

13. Position animation.
14. Rotation animation.
15. Scale animation.
16. Camera animation.
17. Material animation.
18. Light animation.
19. Object visibility animation.
20. Morph target animation.
21. Animated model support.
22. Path-based animation.
23. Follow-path animation.
24. Spring and damping animations.

### C. Scroll-driven animation

25. Page scroll mapping.
26. Element-based scroll mapping.
27. Multiple scroll sources.
28. Scroll-based camera movement.
29. Scroll-based object transformation.
30. Scroll-based material changes.
31. Scroll progress controls.
32. Pinning and section-based animation support.
33. Scroll snapping integration.

### D. Interaction system

34. Mouse hover interactions.
35. Mouse click interactions.
36. Mouse movement interactions.
37. Drag interactions.
38. Object selection interactions.
39. Double-click interactions.
40. Keyboard interactions.
41. Touch interactions for mobile.
42. Conditional interaction rules.
43. Interaction sequences.
44. Trigger and action editor.

### E. Camera system

45. Multiple cameras.
46. Camera transitions.
47. Orbit camera.
48. Perspective and orthographic cameras.
49. Camera constraints.
50. Focus on selected object.

---

## Milestone 9 – Physics, Particles & Advanced Visual Effects

**Goal:** More life and realism in 3D scenes.  
**Expected result:** Engaging experiences with physics, particles, and cinematic effects.

### A. Physics

1. Gravity.
2. Collision detection.
3. Rigid body simulation.
4. Static and dynamic bodies.
5. Collision shapes.
6. Mass and density.
7. Friction.
8. Restitution (bounciness).
9. Constraints and joints.
10. Physics-based object interactions.
11. Physics preview in Studio.

### B. Advanced effects

12. Particle systems.
13. Particle emitters.
14. Particle disintegration.
15. Particle explosions.
16. Object trails.
17. Smoke effects.
18. Fire effects.
19. Spark effects.
20. Floating particles.

### C. Advanced simulations

21. Cloth simulation.
22. Soft-body simulation.
23. Simple fluid effects.
24. Wind simulation.
25. Collision-based animations.

### D. Visual effects

26. Motion blur.
27. Glow effects.
28. Distortion effects.
29. Dissolve transitions.
30. Procedural effects.

---

## Milestone 10 – Cloud Backend, Accounts & Project Management

**Goal:** MotionForge as an online platform (not only local JSON).  
**Expected result:** Scenes and assets accessible anywhere without manual file management.

### A. Authentication

1. User registration.
2. Login and logout.
3. Email verification.
4. Forgot password.
5. Google authentication.
6. User profile management.
7. Account settings.
8. Session management.

### B. Project management

9. Create projects.
10. Rename projects.
11. Duplicate projects.
12. Delete projects.
13. Cloud scene storage.
14. Automatic cloud saving.
15. Project thumbnails.
16. Project search.
17. Project categories.
18. Recent projects.

### C. Version management

19. Scene version history.
20. Restore previous versions.
21. Save named versions.
22. Track project updates.

### D. Asset management

23. Cloud GLB storage.
24. Texture storage.
25. Asset library.
26. Asset reuse between projects.
27. Upload and download management.
28. Asset optimization.

### E. User dashboard

29. My Projects.
30. Recent Projects.
31. My Assets.
32. My Templates.
33. My Purchases.
34. Published Scenes.
35. Account and billing settings.

---

## Milestone 11 – MotionForge Cloud Publishing & Website Integration

**Goal:** Publish scenes and embed them on any website.  
**Expected result:** Publish once; embed in React, Next.js, Webflow, Framer, etc., without self-managing 3D hosting.

### A. Publishing

1. Publish scene.
2. Update published scene.
3. Unpublish scene.
4. Generate unique public URL.
5. Scene version management.
6. Public and private publishing options.
7. Scene preview links.

### B. Embedding

8. Iframe embed code.
9. JavaScript embed SDK.
10. React embed component.
11. Next.js integration.
12. Responsive embedding.
13. Fullscreen support.
14. Custom canvas dimensions.
15. Loading and fallback screens.
16. Custom embed configurations.

### C. Hosting

17. Cloud asset hosting.
18. CDN integration.
19. GLB and texture delivery.
20. Asset caching.
21. Compressed asset delivery.
22. Secure asset access.
23. Custom domain support.

### D. Analytics

24. Scene view tracking.
25. Unique visitor tracking.
26. Embed usage tracking.
27. Basic performance analytics.
28. Bandwidth usage tracking.

---

## Milestone 12 – Template Marketplace & Digital Products

**Goal:** Revenue from professionally designed editable 3D templates (not static models alone).  
**Expected result:** Purchase → open in Studio → customize → publish.

### A. Marketplace website

1. Template marketplace homepage.
2. Template categories.
3. Template search.
4. Template filters.
5. Free and premium templates.
6. Template detail pages.
7. Preview images and videos.
8. Interactive template previews.
9. Template ratings and reviews.
10. Related template recommendations.
11. Featured templates.
12. New and trending templates.

### B. Template purchasing

13. Purchase templates.
14. Payment gateway integration.
15. Order management.
16. Purchase history.
17. Download permissions.
18. License management.
19. Refund handling.
20. Secure template access.

### C. Template import into Studio

21. Open purchased template in Studio.
22. Import template JSON.
23. Import associated GLB models.
24. Import textures and materials.
25. Restore hierarchy and object relationships.
26. Restore animations and keyframes.
27. Restore interactions.
28. Preserve scene configuration.
29. Replace template assets.
30. Save customized template as a new project.

### D. Template creator system

31. Upload templates.
32. Add template descriptions.
33. Upload preview videos.
34. Set template prices.
35. Manage template versions.
36. Submit templates for approval.
37. Creator dashboard.
38. Track template sales.
39. Creator revenue management.
40. Marketplace commission system.

### E. Template categories (examples)

| Category | Examples |
| --- | --- |
| Product showcases | Shoes, watches, phones |
| Website hero sections | 3D animated hero |
| E-commerce | Interactive product displays |
| Technology | Laptop and mobile showcases |
| Automotive | 3D car showcase |
| Branding | 3D logo animations |
| Architecture | 3D building visualization |
| Abstract | Particles and geometric animations |
| Scroll experiences | Cinematic scroll transitions |
| UI elements | 3D buttons, cards, interactive objects |

---

## Milestone 13 – AI-Powered 3D Creation Assistant

**Goal:** Lower the skill floor for complex 3D experiences.  
**Expected result:** Natural-language scene setup (objects, materials, lighting, camera, clips, scroll rules) editable in Studio afterward.

Features:

1. Text-to-scene generation.
2. AI-assisted object creation.
3. Text-to-3D model integration.
4. AI material suggestions.
5. AI lighting suggestions.
6. AI camera positioning.
7. AI animation generation.
8. AI scroll animation generation.
9. AI interaction generation.
10. AI scene optimization.
11. AI asset recommendations.
12. AI template recommendations.
13. Natural language scene editing.
14. AI-assisted error detection.

---

## Milestone 14 – Team Collaboration & Enterprise

**Goal:** Agencies and larger organizations.  
**Expected result:** Shared workspaces and collaboration without emailing scene files.

Features:

1. Team workspaces.
2. Invite team members.
3. Viewer and editor roles.
4. Project sharing.
5. Real-time collaboration.
6. Comments on scenes.
7. Client preview links.
8. Shared team assets.
9. Version comparison.
10. Project activity logs.
11. Organization management.
12. Subscription management.
13. Enterprise authentication and SSO.
14. Docker-based self-hosting.
15. Enterprise security and audit logs.

## Consequences

- `README.md` carries the living checklist (`[x]` / `[~]` / `[ ]`).
- `MASTER_PROMPT.md` §14 lists milestones 1–14 at headline level; detail remains here.
- No application code is implied accepted until a focused implementation doc exists.
- Marketplace and cloud milestones assume **10 → 11 → 12** ordering for storage and publishing APIs.