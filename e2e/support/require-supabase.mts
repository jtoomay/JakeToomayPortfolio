// Preflight for the full-stack e2e server: exits non-zero with a clear message when local
// Supabase isn't reachable, so Playwright fails in seconds instead of after a production build.
// Runs directly under Node 24 (type stripping), so it imports nothing from the project.

const url = process.env.E2E_SUPABASE_URL ?? "http://127.0.0.1:55421";

try {
  // Any HTTP response (even 401/404) means the API gateway is up.
  await fetch(`${url}/auth/v1/health`, { signal: AbortSignal.timeout(5_000) });
} catch {
  console.error(
    `\nLocal Supabase isn't reachable at ${url}.\n` +
      "Start it with `pnpm db:start` (Docker must be running), then rerun `pnpm test:e2e:full`.\n" +
      "To run only the Docker-free suite: `pnpm test:e2e:mocked`.\n",
  );
  process.exit(1);
}

export {};
