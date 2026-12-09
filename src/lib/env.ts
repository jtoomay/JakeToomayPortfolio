/**
 * Environment access in one place. Nothing here throws at import time, so the
 * marketing site still builds and renders when Supabase isn't configured.
 */
import { site } from "@/lib/site";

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

export type ResendConfig = {
  apiKey: string;
  from: string;
  to: string;
  /** Only set in tests, to point the SDK at the mock server. */
  baseUrl?: string;
};

/** Resend's shared test sender. It only delivers to the Resend account owner's address. */
export const DEFAULT_NOTIFY_FROM = "Toomay Contact <onboarding@resend.dev>";

/** Contact-form email notifications. `null` (notifications off) until RESEND_API_KEY is set. */
export function getResendConfig(): ResendConfig | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return {
    apiKey,
    from: process.env.CONTACT_NOTIFY_FROM || DEFAULT_NOTIFY_FROM,
    to: process.env.CONTACT_NOTIFY_TO || site.email,
    baseUrl: process.env.RESEND_BASE_URL || undefined,
  };
}

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://toomay.dev").replace(/\/+$/, "");

export const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || null;
