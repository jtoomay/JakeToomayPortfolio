import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "@/lib/env";
import type { Database } from "./database.types";

export const PROJECT_IMAGES_BUCKET = "project-images";

/**
 * Cookie-less client acting as the anonymous role. Safe inside `'use cache'`
 * because it never reads request data. Returns null when Supabase isn't configured.
 */
export function createPublicClient() {
  const config = getSupabaseConfig();
  if (!config) return null;

  return createClient<Database>(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export function projectImageUrl(path: string | null): string | null {
  const config = getSupabaseConfig();
  if (!path || !config) return null;
  return `${config.url}/storage/v1/object/public/${PROJECT_IMAGES_BUCKET}/${path}`;
}
