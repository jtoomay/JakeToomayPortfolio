import { defineConfig, devices, type PlaywrightTestConfig } from "@playwright/test";
import { ADMIN_STORAGE_STATE, FULL, MOCKED } from "./e2e/support/env";
import { localSupabaseEnv } from "./e2e/support/local-supabase";
import { MOCK_NOTIFY_TO, MOCK_RESEND_BASE_URL } from "./e2e/support/mock-backend";

/**
 * Two flavours of browser test, each in a desktop and a Pixel 7 viewport:
 *
 * - mocked-*: production build against the MSW mock Supabase (test/msw/http-server.ts). No Docker.
 * - full-*:   production build against local Supabase (`pnpm db:start`), URL and key from `supabase status`.
 *
 * Each flavour builds into its own dist dir because NEXT_PUBLIC_* values are inlined at build time.
 * `webServer` is global in Playwright, so only the servers for the selected projects are started:
 * `--project=mocked-*` never touches Docker and `--project=full-*` never starts the mock server.
 * Set E2E_SUITE=mocked|full|all to override the detection.
 */

type Suite = "mocked" | "full";

const isCI = Boolean(process.env.CI);

/**
 * Reuse servers already running on the e2e ports, except in CI and under `pnpm verify:mock`
 * (E2E_FRESH=1), where a leftover server from an older build would test stale code.
 */
const reuseExistingServer = !isCI && !process.env.E2E_FRESH;

/** Which suites the CLI asked for, from `--project` flags (no flags means every project). */
function selectedSuites(argv: string[]): Set<Suite> {
  const override = process.env.E2E_SUITE;
  if (override === "mocked" || override === "full") return new Set([override]);
  if (override === "all") return new Set(["mocked", "full"]);

  const names: string[] = [];
  argv.forEach((arg, index) => {
    if (arg.startsWith("--project=")) names.push(arg.slice("--project=".length));
    else if (arg === "--project" && argv[index + 1]) names.push(argv[index + 1]);
  });
  if (names.length === 0) return new Set(["mocked", "full"]);

  const suites = new Set<Suite>();
  for (const name of names) {
    if (name.startsWith("mocked")) suites.add("mocked");
    else if (name.startsWith("full")) suites.add("full");
    else return new Set(["mocked", "full"]); // A glob or unknown name: start everything to be safe.
  }
  return suites;
}

const suites = selectedSuites(process.argv);

/** `next build && next start`, with the env baked into this flavour's build. */
function nextServer(port: number, env: Record<string, string>) {
  return {
    command: `pnpm exec next build && pnpm exec next start -p ${port}`,
    url: `http://localhost:${port}`,
    env,
    // A production build takes a minute or two; CI runners can be slower.
    timeout: 6 * 60_000,
    reuseExistingServer,
    stdout: "ignore" as const,
    stderr: "pipe" as const,
  };
}

const webServer: NonNullable<PlaywrightTestConfig["webServer"]> = [];

if (suites.has("mocked")) {
  webServer.push(
    {
      // Must be up before the build: prerendering reads projects from it.
      command: "pnpm mock:supabase",
      url: `${MOCKED.supabaseUrl}/__health`,
      env: { MOCK_SUPABASE_PORT: String(MOCKED.supabasePort) },
      timeout: 60_000,
      reuseExistingServer,
      stdout: "ignore",
      stderr: "pipe",
    },
    // Explicit process env wins over .env.local (Next never overrides variables that are already set),
    // so a developer's local keys can't leak into the mocked build. An empty GA ID still counts as set.
    nextServer(MOCKED.port, {
      NEXT_DIST_DIR: MOCKED.distDir,
      NEXT_PUBLIC_SUPABASE_URL: MOCKED.supabaseUrl,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-key",
      IP_HASH_SALT: "e2e-salt",
      NEXT_PUBLIC_SITE_URL: MOCKED.baseURL,
      NEXT_PUBLIC_GA_MEASUREMENT_ID: "",
      // Contact emails go to the mock server's fake Resend API, never the real one.
      RESEND_API_KEY: "re_e2e",
      RESEND_BASE_URL: MOCK_RESEND_BASE_URL,
      CONTACT_NOTIFY_TO: MOCK_NOTIFY_TO,
      CONTACT_NOTIFY_FROM: "Toomay Contact <contact@example.test>",
    }),
  );
}

if (suites.has("full")) {
  // Fail before spending a minute on the build if local Supabase isn't running.
  // Pinned to local Supabase: setup/teardown seed it, so .env.local pointing at a hosted
  // project must never route e2e writes to production.
  const server = nextServer(FULL.port, { NEXT_DIST_DIR: FULL.distDir, ...localSupabaseEnv() });
  webServer.push({ ...server, command: `node e2e/support/require-supabase.mts && ${server.command}` });
}

const mobile = devices["Pixel 7"];
const desktop = devices["Desktop Chrome"];

export default defineConfig({
  testDir: "./e2e",
  // Both flavours share state (the mock DB, the local database, one admin session), so tests run
  // one at a time. The mocked suite still finishes in about a minute.
  fullyParallel: false,
  workers: 1,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI
    ? [["github"], ["list"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  expect: { timeout: 10_000 },
  use: {
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer,
  projects: [
    {
      name: "mocked-desktop",
      testDir: "./e2e/mocked",
      use: { ...desktop, baseURL: MOCKED.baseURL },
    },
    {
      name: "mocked-mobile",
      testDir: "./e2e/mocked",
      use: { ...mobile, baseURL: MOCKED.baseURL },
    },
    {
      name: "full-setup",
      testMatch: /global-setup\.ts/,
      teardown: "full-teardown",
      use: { ...desktop, baseURL: FULL.baseURL },
    },
    {
      name: "full-teardown",
      testMatch: /global-teardown\.ts/,
      use: { baseURL: FULL.baseURL },
    },
    {
      name: "full-desktop",
      testDir: "./e2e/full",
      dependencies: ["full-setup"],
      use: { ...desktop, baseURL: FULL.baseURL, storageState: ADMIN_STORAGE_STATE },
    },
    {
      name: "full-mobile",
      testDir: "./e2e/full",
      dependencies: ["full-setup"],
      use: { ...mobile, baseURL: FULL.baseURL, storageState: ADMIN_STORAGE_STATE },
    },
  ],
});
