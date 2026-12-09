import { execFileSync } from "node:child_process";
import { FULL } from "./env";

/**
 * Env for the full-stack e2e build, pinned to local Supabase.
 *
 * The full suite seeds and cleans up users through local Supabase, so the app under test must
 * talk to the same database. Passing these explicitly wins over .env.local (Next never overrides
 * variables that are already set), so pointing .env.local at a hosted project can never send
 * e2e writes to production.
 *
 * Returns only the URL when local Supabase isn't running; the preflight
 * (require-supabase.mts) then stops the run with a clear message before the build starts.
 */
export function localSupabaseEnv(): Record<string, string> {
  const env: Record<string, string> = {
    NEXT_PUBLIC_SUPABASE_URL: FULL.supabaseUrl,
    // An empty key turns contact emails off, so a real key in .env.local never sends mail from e2e.
    RESEND_API_KEY: "",
  };

  const fromEnv = process.env.E2E_SUPABASE_PUBLISHABLE_KEY;
  if (fromEnv) return { ...env, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: fromEnv };

  try {
    const output = execFileSync("pnpm", ["exec", "supabase", "status", "-o", "env"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    const key = output.match(/^PUBLISHABLE_KEY="?([^"\n]+)"?$/m)?.[1];
    if (key) env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = key;
  } catch {
    // Not running: the preflight reports it.
  }
  return env;
}
