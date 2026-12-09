# Toomay Application Development

Marketing site and admin dashboard for **Toomay Application Development** (a Toomay LLC company): websites, iOS/Android apps, desktop software and custom business tools built by Jake Toomay in Overland Park, KS.

- **Public site**: homepage, `/work` and `/work/[slug]`, with a contact form that saves to the database.
- **Admin** (`/admin`): contact inbox, projects (with images), testimonials, and a settings/status page.

## Stack

| Piece       | Choice                                                                          |
| ----------- | ------------------------------------------------------------------------------- |
| Framework   | Next.js 16 (App Router, Cache Components, React Compiler), React 19, TypeScript |
| Styling     | Tailwind CSS v4, light/dark themes                                              |
| Data & auth | Supabase (Postgres, Auth, Storage) via `@supabase/ssr`                          |
| Validation  | zod                                                                             |
| Analytics   | Google Analytics 4 via `@next/third-parties` (off until an ID is set)           |

### How the pieces fit

- `src/lib/queries/projects.ts` and `testimonials.ts` are the public readers. They use `'use cache'` with the `projects` / `testimonials` cache tags, and fall back to empty results if the database is unreachable, so the marketing site always renders.
- `src/actions/*` are Server Actions. Every admin action calls `requireAdmin()` and then `updateTag(...)` so the public pages update immediately.
- `src/proxy.ts` (Next 16's replacement for middleware) refreshes the session and sends signed-out visitors on `/admin/*` to the login page. The real gate is `requireAdmin()` in `src/lib/auth.ts`. Row Level Security in Postgres is a third layer.
- The contact form goes through the `submit_contact` database function, which rate-limits to 3 messages per 10 minutes per visitor (a salted hash of the IP, never the raw IP). Anonymous users can't insert into the table directly.

## Local setup

**Prerequisites:** Node 20+, pnpm, and Docker Desktop (running).

> **Always use the project's Supabase CLI** (`pnpm db:*` or `pnpm supabase …`), never a global `supabase` (for example from Homebrew). This project pins CLI v3, which reads `supabase/config.jsonc`. An older global v2 ignores that file, falls back to the default ports (54321/54322), and fails with "port is already allocated" when another local Supabase project is running.

```bash
pnpm install
pnpm db:start            # starts local Supabase in Docker (first run downloads images)
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable                               | Where it comes from                                              |
| -------------------------------------- | ---------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | `API_URL` from `pnpm supabase status` (`http://127.0.0.1:55421`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `PUBLISHABLE_KEY` from `pnpm supabase status`                    |
| `IP_HASH_SALT`                         | Any random string: `openssl rand -hex 32`                        |
| `NEXT_PUBLIC_SITE_URL`                 | `http://localhost:3000`                                          |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID`        | Leave empty locally                                              |

Keep `.env.local` pointed at **local** Supabase. Production values live in Vercel, not in this file. (The full e2e suite always uses local Supabase regardless, so it can never write test data to production.)

Then:

```bash
pnpm dev                 # http://localhost:3000
```

### Local URLs

This project uses the **5542x** port range so it can run next to other local Supabase projects on the default ports.

| Service                   | URL                                                       |
| ------------------------- | --------------------------------------------------------- |
| Site                      | http://localhost:3000                                     |
| Admin                     | http://localhost:3000/admin                               |
| Supabase API              | http://127.0.0.1:55421                                    |
| Supabase Studio           | http://127.0.0.1:55423                                    |
| Mailpit (captured emails) | http://127.0.0.1:55424                                    |
| Postgres                  | `postgresql://postgres:postgres@127.0.0.1:55422/postgres` |

### Create your admin user

Sign-ups are disabled, so admin accounts are created by hand.

1. Open Studio → **Authentication → Users → Add user → Create new user**. Use `jake@toomay.dev`, set a password, and tick **Auto confirm user**.
2. Open Studio → **SQL Editor** and run:

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'jake@toomay.dev'
   on conflict do nothing;
   ```

3. Sign in at http://localhost:3000/admin/login.

`pnpm db:reset` wipes **everything**, including users. After a reset, repeat these steps. The seed file runs the same insert, so it also works if the user exists when seeding runs.

To give someone else admin access, create their user and run the insert with their email.

### Database scripts

| Command         | What it does                                                             |
| --------------- | ------------------------------------------------------------------------ |
| `pnpm db:start` | Start local Supabase                                                     |
| `pnpm db:stop`  | Stop it (data is kept)                                                   |
| `pnpm db:reset` | Recreate the database from `supabase/migrations` and `supabase/seed.sql` |
| `pnpm db:types` | Regenerate `src/lib/supabase/database.types.ts` after a schema change    |

Schema changes go in a **new** migration file: `pnpm supabase migration new <name>`. Never edit a migration that has already been pushed to production.

## Testing

| Command                         | What it runs                                         | Needs Docker?         |
| ------------------------------- | ---------------------------------------------------- | --------------------- |
| `pnpm test` / `pnpm test:watch` | Vitest unit and component tests (MSW fakes Supabase) | No                    |
| `pnpm test:coverage`            | Unit tests with coverage thresholds                  | No                    |
| `pnpm test:e2e:mocked`          | Playwright against the MSW mock Supabase             | No                    |
| `pnpm test:e2e:full`            | Playwright against local Supabase                    | Yes (`pnpm db:start`) |
| `pnpm test:e2e`                 | Both browser suites                                  | Yes                   |
| `pnpm test:all`                 | Lint, types, unit coverage, then both browser suites | Yes                   |

### Browser tests (Playwright)

Specs live in `e2e/`. Each suite runs in two projects, desktop Chrome and a Pixel 7 phone. Playwright builds and starts the app itself; you don't need `pnpm dev` running.

- **Mocked** (`e2e/mocked/`, port 3100): starts the mock Supabase from `test/msw/` (`pnpm mock:supabase`, port 54999), then runs `next build && next start` against it. It covers the public site: every homepage section, mobile layout, nav and the mobile drawer, theme toggle, reduced motion, the contact form (success, validation, bot check, rate limit), `/work`, 404s (including `noindex` on soft 404s), a simulated database outage (`POST /__outage` on the mock), `robots.txt`, `sitemap.xml`, and that Google Analytics is off.
- **Full** (`e2e/full/`, port 3200): builds against local Supabase (URL and key come from `pnpm supabase status`, overriding `.env.local`) and drives the admin like a real user: sign-in rules, contact form → inbox → read/archive/restore/delete, projects with an image upload, reorder/unpublish/delete, testimonials, and sign out.

How the full suite treats your local data:

- Setup creates throwaway users (`e2e-admin@example.test`, `e2e-signout@example.test`, and the non-admin `e2e-user@example.test`) with random passwords. Their credentials and the saved admin session go in `e2e/.auth/` (gitignored).
- Everything a test creates is tagged `e2e-…` (titles, slugs, names) or uses an `@example.test` email. Teardown deletes exactly those rows, their uploaded images, and the e2e users, even when tests fail. Your own users, messages, projects and testimonials are never touched.
- If Supabase isn't running, the run stops immediately and tells you to run `pnpm db:start`.

Good to know:

- Each suite does a production build into its own folder (`.next-e2e-mocked`, `.next-e2e-full`), because `NEXT_PUBLIC_*` values are baked in at build time. Expect a minute or two before the first test. Locally, a server already running on 3100/3200 is reused, so restarting it is what picks up code changes.
- The builds add their type folders to `tsconfig.json`'s `include` and point `next-env.d.ts` at the last build. That's normal Next.js behaviour; `pnpm dev` points it back.
- Tests run one at a time because they share a database (and the mock DB).
- Any browser `console.error` or uncaught page error fails the test (the `consoleGuard` fixture in `e2e/support/fixtures.ts`). A test that expects one declares it: `test.use({ allowedConsoleErrors: [/pattern/] })`.
- `pnpm exec playwright show-report` opens the last HTML report. Failed tests keep a trace: `pnpm exec playwright show-trace test-results/<test>/trace.zip`.
- First time only: `pnpm exec playwright install chromium`.

### CI

`.github/workflows/ci.yml` runs on pull requests and pushes to `develop` and `main`, in three parallel jobs:

1. **checks**: install, lint, `next typegen && tsc --noEmit`, `test:coverage`, `build`.
2. **e2e-mocked**: the mocked browser suite. No Docker.
3. **e2e-full**: starts Supabase on the runner (`supabase start`, `db reset`), writes `.env.local` from `supabase status`, then runs the full suite.

No repository secrets are needed. When a browser job fails, the Playwright report and traces are uploaded as an artifact on the run.

## Environments & release

| Environment  | Branch      | Runs on                   | Database                      |
| ------------ | ----------- | ------------------------- | ----------------------------- |
| Feature work | `feature/*` | Your machine              | Local Supabase                |
| **QA**       | `develop`   | Your machine (`pnpm dev`) | Local Supabase + `.env.local` |
| **Prod**     | `main`      | Vercel                    | Hosted Supabase project       |

**Flow:** branch from `develop` as `feature/<name>` → open a PR into `develop` → check it locally (QA) → open a PR from `develop` into `main` to release.

### QA checklist (on `develop`)

1. `pnpm db:reset` (proves the migrations apply cleanly from scratch), then recreate the admin user.
2. `pnpm build && pnpm lint`.
3. `pnpm dev` and click through: submit the contact form, see it in the inbox, edit a project and a testimonial, and check the homepage and `/work` update.

### One-time production setup

1. **Create the hosted Supabase project** at [supabase.com/dashboard](https://supabase.com/dashboard). Pick a region near Kansas City (for example, US East) and save the database password.
2. **Turn off sign-ups**: Authentication → Sign In / Providers → disable "Allow new users to sign up".
3. **Push the schema** from your machine:

   ```bash
   pnpm supabase login
   pnpm supabase link --project-ref <your-project-ref>
   pnpm supabase db push --remote   # applies supabase/migrations; never runs seed.sql
   ```

   `--remote` is required: CLI v3 pushes to the **local** database by default, even when linked. Check the `Target:` line in the output names your hosted project.

4. **Create the admin user** in the hosted dashboard (Authentication → Add user), then run the `insert into public.admins …` SQL above in the hosted SQL Editor.
5. **Set up Vercel** (Import the GitHub repo, or reuse an existing project): Framework preset **Next.js** with no build-command or output-directory overrides, production branch `main`. Set these environment variables for **Production**:

   | Variable                               | Value                                                                                                                                                                                          |
   | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | `NEXT_PUBLIC_SUPABASE_URL`             | Project Settings → API → Project URL (`https://<ref>.supabase.co`)                                                                                                                             |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Project Settings → API Keys → publishable key                                                                                                                                                  |
   | `IP_HASH_SALT`                         | A new random value (`openssl rand -hex 32`). Don't reuse the local one. Mark it **Sensitive** and never prefix it with `NEXT_PUBLIC_`. Changing it later only resets contact-form rate limits. |
   | `NEXT_PUBLIC_SITE_URL`                 | `https://toomay.dev`                                                                                                                                                                           |
   | `NEXT_PUBLIC_GA_MEASUREMENT_ID`        | Your GA4 ID (`G-…`). **Production only.**                                                                                                                                                      |

6. In Supabase → Authentication → URL Configuration, set the Site URL to `https://toomay.dev`.

### Releasing a change

1. Merge `develop` into `main` via a PR.
2. If the release includes new migrations: `pnpm supabase db push --remote` (still linked to the production project). Push the migrations **before** the new code goes live when the code depends on them.
3. The host deploys `main` automatically.

`NEXT_PUBLIC_*` values are baked in at build time, so changing one means redeploying.

## Using the admin

Go to `/admin` and sign in. The dashboard works on a phone.

- **Inbox**: every contact-form message, newest first. The number next to Inbox counts unread messages. Filter by All / New / Read / Archived. Opening a message marks it read. From a message you can **Reply by email** (opens your mail app with the address and subject filled in), **Mark unread**, **Archive**, or **Delete** (press Delete, then confirm).
- **Projects**: the portfolio.
  - **New project**: title, optional slug (built from the title if left blank), summary (shown on cards), description, comma-separated tags, live URL and an image (PNG/JPEG/WebP/AVIF, up to 5 MB).
  - **Published** projects appear on `/work`. **Featured** published projects also show on the homepage.
  - Use ↑ / ↓ to set the order. Uploading a new image replaces the old one.
  - A seeded project called "Sample: Local Bakery Ordering App" exists so the layout has content. Unpublish or delete it once you add real work.
- **Testimonials**: add a quote with the client's name and role/company, then publish it. Reorder with ↑ / ↓; use **Edit** to change or delete. The homepage section stays hidden until at least one is published.
- **Settings**: shows whether Google Analytics is configured, with setup steps and a link to analytics.google.com, plus the contact email and which Supabase environment the site is connected to.

Changes to projects and testimonials show on the public site right away.

## Google Analytics

Tracking loads only when `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set, and only on marketing pages, never in `/admin`. Set it in production only, so local QA doesn't pollute your numbers. View reports at [analytics.google.com](https://analytics.google.com).
