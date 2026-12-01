/**
 * Environment access in one place. Nothing here throws at import time, so the
 * marketing site still builds and renders when Supabase isn't configured.
 */

export type SupabaseConfig = { url: string; key: string };

export function getSupabaseConfig(): SupabaseConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

export function requireSupabaseConfig(): SupabaseConfig {
  const config = getSupabaseConfig();
  if (!config) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    );
  }
  return config;
}

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://toomay.dev").replace(/\/+$/, "");

export const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || null;
