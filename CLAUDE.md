@AGENTS.md

## Working rules

- Avoid Bash commands unless strictly necessary. Prefer Read/Write/Edit. Use Bash only for package installs, dev servers, builds, and CLIs (supabase, git).
- Mobile-first: write base styles for phones, then enhance with breakpoints. Every page must work at 375px.
- Branching: `feature/*` → PR into `develop` (QA, run locally) → PR into `main` (Prod, hosted).

## Testing (required)

The site must stay fully functional at all times, so tests are part of every change:

- Every new feature or bug fix must add or update tests in the same change:
  - **Unit/component tests** (Vitest + Testing Library), co-located as `*.test.ts(x)` next to the source.
  - **Backend mocks** (MSW) in `test/msw/` — keep handlers and the fake DB in sync with `supabase/migrations/`.
  - **Browser tests** (Playwright) in `e2e/mocked/` for public flows and `e2e/full/` for flows that need the real local Supabase (admin, contact → inbox).
- `pnpm verify:mock` (or `npm run verify:mock`) is the pre-push gate: it formats with Prettier, then runs lint, typecheck, unit tests with coverage, and the mocked browser tests (which run a fresh production build), all against the mock backend. It must end with the green "safe to push" line before opening a PR or pushing to `develop`/`main`.
- When a change touches flows covered by `e2e/full/` (admin, contact → inbox), also run `pnpm test:e2e:full` (needs `pnpm db:start`). `pnpm test:all` runs both suites.
- CI runs the same checks on every PR into `develop`/`main`, including `pnpm format:check`.
- Never lower the coverage thresholds in `vitest.config.mts` or skip/delete a failing test to get green — fix the code or the test.
- Report errors through `reportError()` in `src/lib/report-error.ts`, never bare `console.error` (Sentry will be wired in there).
