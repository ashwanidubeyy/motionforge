# 0006 – Studio app shell (M1.10)

Date: 2026-12-07
Milestone / task: M1 – step 10
Status: partial — **implemented, awaiting manual verification**

## Objective

Dark full-viewport editor shell in `apps/studio` (Vite + React 19 + Tailwind 4). Center viewport area is a placeholder only; no R3F, Three.js, or scene code.

## What was implemented

- CSS grid layout: top bar, left hierarchy, center viewport placeholder, right inspector, collapsed timeline bar.
- Design tokens in `src/index.css` (`@theme` + `:root` panel width variables).
- Components: `TopBar`, `SidePanel`, `ViewportPlaceholder`, `TimelinePanel`, `EditorShell`; thin `App`.
- UI copy centralized in `src/constants/ui.ts` (milestone labels, no fake actions).
- Vite dev server port **5173** (`strictPort`).
- ESLint: `eslint-plugin-react-hooks@7.1.1` (MIT, `eslint` peer includes `^10.0.0`). **`eslint-plugin-react@7.37.5` not used** — peer capped at ESLint 9.7.
- Vitest + jsdom + Testing Library: one shell smoke test.

## Files created or modified

- `apps/studio/src/components/*`, `constants/ui.ts`, `index.css`, `App.tsx`
- `apps/studio/eslint.config.js`, `vitest.config.ts`, `vitest.setup.ts`, `src/App.test.tsx`
- `apps/studio/vite.config.ts`, `package.json`, `tsconfig.json`
- `docs/ai/decisions/0005-defer-shadcn-and-react-router.md`

## Dependencies added (exact versions)

| Package | Version | License | Where |
| ------- | ------- | ------- | ----- |
| eslint-plugin-react-hooks | 7.1.1 | MIT | root `devDependencies` |
| @testing-library/react | 16.3.3 | MIT | studio |
| @testing-library/dom | 10.4.2 | MIT | studio |
| @testing-library/jest-dom | 8.0.0 | MIT | studio |
| jsdom | 31.0.1 | MIT | studio |
| vitest | 5.1.2 | MIT | studio (aligns with root) |

No new workspace packages (`@motionforge/schema` / core / runtime not wired in M1.10). No Zustand store (timeline fixed collapsed height).

## Verification (real results)

```
node -v
v26.14.0

pnpm install --frozen-lockfile
Done

pnpm --filter @motionforge/studio typecheck — exit 0
pnpm --filter @motionforge/studio lint — exit 0
pnpm --filter @motionforge/studio test — 1 passed (1)
pnpm --filter @motionforge/studio build — exit 0

pnpm turbo run typecheck lint test — 12 successful, 12 total
```

## Manual dev server

```bash
pnpm --filter @motionforge/studio dev
```

Open `http://localhost:5173`.

## Incomplete / TODO

- Manual UI sign-off (see session checklist).
- M1.11 viewport — not started.

## Related docs

- `decisions/0005-defer-shadcn-and-react-router.md`