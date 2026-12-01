// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/** env.ts reads some values at import time, so each test imports a fresh copy. */
async function loadEnv(vars: Record<string, string> = {}) {
  for (const [name, value] of Object.entries(vars)) vi.stubEnv(name, value);
  return import("./env");
}

beforeEach(() => {
  vi.resetModules();
});

describe("getSupabaseConfig", () => {
  it("returns the URL and key when both are set", async () => {
    const { getSupabaseConfig } = await loadEnv();
    expect(getSupabaseConfig()).toEqual({ url: "http://supabase.test", key: "sb_publishable_test" });
  });

  it.each(["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"])(
    "returns null when %s is missing",
    async (name) => {
      const { getSupabaseConfig } = await loadEnv({ [name]: "" });
      expect(getSupabaseConfig()).toBeNull();
    },
  );
});

describe("requireSupabaseConfig", () => {
  it("returns the config when present", async () => {
    const { requireSupabaseConfig } = await loadEnv();
    expect(requireSupabaseConfig().url).toBe("http://supabase.test");
  });

  it("throws a helpful error when missing", async () => {
    const { requireSupabaseConfig } = await loadEnv({ NEXT_PUBLIC_SUPABASE_URL: "" });
    expect(() => requireSupabaseConfig()).toThrow(/Supabase is not configured/);
  });
});

describe("siteUrl", () => {
  it("strips trailing slashes", async () => {
    const { siteUrl } = await loadEnv({ NEXT_PUBLIC_SITE_URL: "https://staging.toomay.dev//" });
    expect(siteUrl).toBe("https://staging.toomay.dev");
  });

  it("defaults to the production domain", async () => {
    const { siteUrl } = await loadEnv({ NEXT_PUBLIC_SITE_URL: "" });
    expect(siteUrl).toBe("https://toomay.dev");
  });
});

describe("gaMeasurementId", () => {
  it("is null when unset", async () => {
    const { gaMeasurementId } = await loadEnv({ NEXT_PUBLIC_GA_MEASUREMENT_ID: "" });
    expect(gaMeasurementId).toBeNull();
  });

  it("is the configured ID", async () => {
    const { gaMeasurementId } = await loadEnv({ NEXT_PUBLIC_GA_MEASUREMENT_ID: "G-TEST123" });
    expect(gaMeasurementId).toBe("G-TEST123");
  });
});
