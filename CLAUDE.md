@AGENTS.md

## Working rules
- Avoid Bash commands unless strictly necessary. Prefer Read/Write/Edit. Use Bash only for package installs, dev servers, builds, and CLIs (supabase, git).
- Mobile-first: write base styles for phones, then enhance with breakpoints. Every page must work at 375px.
- Branching: `feature/*` → PR into `develop` (QA, run locally) → PR into `main` (Prod, hosted).
