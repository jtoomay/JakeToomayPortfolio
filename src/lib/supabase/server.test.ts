// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { nextHeaders } from "@test/mocks/next";
import { createClient } from "./server";

describe("createClient", () => {
  it("returns a client when Supabase is configured", async () => {
    const client = await createClient();
    expect(client.from).toBeTypeOf("function");
  });

  // Regression: CI and first deploys build without Supabase env vars. Reading
  // cookies first lets Next treat admin pages as request-time instead of failing
  // the prerender with "Supabase is not configured".
  it("reads cookies before checking the config", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    nextHeaders.cookies.mockClear();

    await expect(createClient()).rejects.toThrow("Supabase is not configured");
    expect(nextHeaders.cookies).toHaveBeenCalledOnce();
  });
});
