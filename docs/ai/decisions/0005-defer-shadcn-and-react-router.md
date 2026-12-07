# 0005 – Defer shadcn/ui and React Router

Date: 2026-12-07
Status: accepted

## Context

M1.10 is a static editor shell without real features. Adding a component library or client router now would add dependencies and structure before requirements exist.

## Options considered (with trade-offs)

- **Add shadcn/ui in M1.10:** faster polished widgets later, but CLI setup, Radix peers, and unused primitives in the tree.
- **Defer shadcn/ui:** plain Tailwind shell now; adopt when the **M2 inspector** needs shared form controls.
- **Add React Router in M1.10:** ready for multiple pages, but only one screen exists today.
- **Defer React Router:** add when a **second screen** (e.g. project list, settings) is in scope.

## Decision

- **shadcn/ui** deferred until the first milestone that needs reusable component primitives (**M2 inspector**).
- **React Router** deferred until a **second Studio screen** is implemented.

## Consequences

- M1.10–M1.16 use Tailwind 4 tokens and small local components only.
- Revisit this decision when starting M2 inspector UI or a second route.