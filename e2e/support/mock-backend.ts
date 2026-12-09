import { readFile } from "node:fs/promises";
import path from "node:path";
import type { BrowserContext } from "@playwright/test";
import { MOCKED } from "./env";

/** The published, featured project in the mock seed (mirrors supabase/seed.sql). */
export const SEED_PROJECT = {
  slug: "sample-local-bakery-ordering-app",
  title: "Sample: Local Bakery Ordering App",
} as const;

/** Test controls exposed by the MSW mock Supabase server (test/msw/http-server.ts). */
export const mockBackend = {
  /** Restores the seed data, or empties every table with `{ empty: true }`. */
  async reset(options: { empty?: boolean } = {}) {
    const response = await fetch(`${MOCKED.supabaseUrl}/__reset`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(options),
    });
    if (!response.ok) throw new Error(`POST /__reset failed (${response.status})`);
  },

  /** Simulates an unreachable database: every Supabase route answers 503 until restored. */
  async setOutage(down: boolean) {
    const response = await fetch(`${MOCKED.supabaseUrl}/__outage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ down }),
    });
    if (!response.ok) throw new Error(`POST /__outage failed (${response.status})`);
  },

  /** A JSON snapshot of the in-memory tables. */
  async snapshot(): Promise<unknown> {
    const response = await fetch(`${MOCKED.supabaseUrl}/__db`);
    if (!response.ok) throw new Error(`GET /__db failed (${response.status})`);
    return response.json();
  },

  /** Emails the app sent through the fake Resend API (RESEND_BASE_URL points at the mock server). */
  async emails(): Promise<MockEmail[]> {
    const { emails } = (await this.snapshot()) as { emails: MockEmail[] };
    return emails;
  },
};

/** The JSON body the Resend SDK posted (snake_case, as on the wire). */
export type MockEmail = {
  from: string;
  to: string[];
  reply_to?: string;
  subject: string;
  html: string;
  text: string;
};

/** Where the mocked build sends email: the mock server, under /resend. */
export const MOCK_RESEND_BASE_URL = `${MOCKED.supabaseUrl}/resend`;
export const MOCK_NOTIFY_TO = "jake@example.test";

/**
 * Public pages read the database through 'use cache', so the build bakes the seed data into the
 * prerendered pages and later mock-DB changes don't show up for hours. Draft mode makes Next render
 * the request fresh, re-run cached functions, and *not* write the result back to the cache, so a
 * test can see the live mock DB without affecting what other tests get served.
 */
export async function enableDraftMode(context: BrowserContext) {
  const manifestPath = path.resolve(MOCKED.distDir, "prerender-manifest.json");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as {
    preview: { previewModeId: string };
  };
  await context.addCookies([
    {
      name: "__prerender_bypass",
      value: manifest.preview.previewModeId,
      url: MOCKED.baseURL,
    },
  ]);
}
