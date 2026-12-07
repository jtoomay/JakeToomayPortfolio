// @vitest-environment node
import { buildTestimonial } from "@test/fixtures";
import { nextCache } from "@test/mocks/next";
import { db } from "@test/msw/db";
import { failTable } from "@test/msw/failures";
import { describe, expect, it, vi } from "vitest";
import { reportError } from "@/lib/report-error";
import { getPublishedTestimonials } from "./testimonials";

vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }));

describe("getPublishedTestimonials", () => {
  it("returns published testimonials in sort order", async () => {
    db.testimonials.push(
      buildTestimonial({ name: "Second", sort_order: 1 }),
      buildTestimonial({ name: "Hidden", sort_order: 0, published: false }),
      buildTestimonial({ name: "First", sort_order: 0, role: null }),
    );

    const testimonials = await getPublishedTestimonials();

    expect(testimonials.map((testimonial) => testimonial.name)).toEqual(["First", "Second"]);
    expect(testimonials[0]).toEqual({
      id: expect.any(String),
      name: "First",
      role: null,
      quote: expect.any(String),
    });
    expect(nextCache.cacheTag).toHaveBeenCalledWith("testimonials");
    expect(nextCache.cacheLife).toHaveBeenCalledWith("hours");
  });

  it("degrades to an empty list and reports the error", async () => {
    const message = failTable("get", "testimonials");

    expect(await getPublishedTestimonials()).toEqual([]);
    expect(reportError).toHaveBeenCalledWith(
      expect.objectContaining({ message }),
      { message: "Failed to load testimonials" },
      { level: "warn" },
    );
    expect(nextCache.cacheLife).toHaveBeenCalledWith("minutes");
    expect(nextCache.cacheLife).not.toHaveBeenCalledWith("hours");
  });

  it("returns an empty list when Supabase isn't configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    db.testimonials.push(buildTestimonial());

    expect(await getPublishedTestimonials()).toEqual([]);
  });
});
