# 0013 – M2.17 translate gizmo stays manual in e2e

Date: 2026-12-08
Status: accepted

## Context

M2.17 requires Playwright smoke coverage without blocking the milestone on flaky canvas/gizmo hit targets. The milestone plan time-boxes automated gizmo drag.

## Options considered (with trade-offs)

- **Automate translate gizmo drag in Playwright:** High flake risk (WebGL canvas coordinates, R3F controls, DPI). Could consume a large fraction of a session with uncertain CI stability.
- **Smoke via toolbar, hierarchy, keyboard undo, file IO, autosave:** Stable locators; matches owner-critical flows; leaves gizmo to manual checklist.

## Decision

Do **not** assert translate-gizmo drag in Playwright for M2.17. E2e covers add, hierarchy select, undo, Download JSON, reload + autosave restore, and Open JSON. Gizmo drag remains on the owner manual milestone checklist (and future e2e only if a reliable DOM-level hook appears).

## Consequences

- KI-004 is narrowed: Studio has automated smoke, not full rendering/gizmo regression.
- M2.17 implementation doc links here; no brittle canvas drag in CI.