import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { requireSupabaseConfig } from "@/lib/env";
import type { Database } from "./database.types";

/** Per-request client that acts as the signed-in user (admin pages and actions). */
export async function createClient() {
  // Read cookies first: it marks the route as request-time, so a build without
  // Supabase env vars (CI, first deploy) never tries to prerender admin pages.
  const cookieStore = await cookies();
  const { url, key } = requireSupabaseConfig();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components can't write cookies. The proxy refreshes the session instead.
        }
      },
    },
  });
}
