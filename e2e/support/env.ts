import path from "node:path";

/** Ports, URLs and paths shared by playwright.config.ts, setup/teardown and specs. */

const mockPort = Number(process.env.MOCK_SUPABASE_PORT ?? 54999);

export const MOCKED = {
  port: 3100,
  baseURL: "http://localhost:3100",
  distDir: ".next-e2e-mocked",
  supabasePort: mockPort,
  supabaseUrl: `http://127.0.0.1:${mockPort}`,
} as const;

export const FULL = {
  port: 3200,
  baseURL: "http://localhost:3200",
  distDir: ".next-e2e-full",
  supabaseUrl: process.env.E2E_SUPABASE_URL ?? "http://127.0.0.1:55421",
} as const;

// Playwright always runs from the repo root (where playwright.config.ts lives).
const authDir = path.resolve("e2e", ".auth");

/** Gitignored. Holds the generated e2e passwords and the signed-in admin session. */
export const CREDS_FILE = path.join(authDir, "creds.json");
export const ADMIN_STORAGE_STATE = path.join(authDir, "admin.json");

/**
 * Everything the full-stack suite writes is tagged with this prefix (titles, slugs, names) or uses
 * an @example.test address, so teardown deletes exactly what the tests created and nothing else.
 */
export const E2E_PREFIX = "e2e-";
export const E2E_EMAIL_DOMAIN = "example.test";

export const E2E_USERS = {
  admin: `e2e-admin@${E2E_EMAIL_DOMAIN}`,
  /** Signs out in its own spec. Separate from `admin` because sign-out revokes every session of that user. */
  signOut: `e2e-signout@${E2E_EMAIL_DOMAIN}`,
  nonAdmin: `e2e-user@${E2E_EMAIL_DOMAIN}`,
} as const;

export type E2EUser = keyof typeof E2E_USERS;
export type Creds = Record<E2EUser, { email: string; password: string }>;
