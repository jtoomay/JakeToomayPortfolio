// @vitest-environment node
import { buildProject, buildSubmission, buildTestimonial } from "@test/fixtures";
import { describe, expect, it, vi } from "vitest";
import { toAdminProject, toAdminTestimonial, toProject, toSubmission, toTestimonial } from "./mappers";

describe("project mappers", () => {
  const row = buildProject({
    slug: "bakery",
    title: "Bakery",
    tags: ["Web app"],
    image_path: "projects/abc.png",
    live_url: "https://bakery.example",
    featured: true,
    published: false,
  });

  it("maps a row to the public shape with a storage image URL", () => {
    expect(toProject(row)).toEqual({
      id: row.id,
      slug: "bakery",
      title: "Bakery",
      summary: row.summary,
      description: row.description,
      tags: ["Web app"],
      imageUrl: "http://supabase.test/storage/v1/object/public/project-images/projects/abc.png",
      liveUrl: "https://bakery.example",
      featured: true,
    });
  });

  it("has no image URL without an image or without Supabase config", () => {
    expect(toProject({ ...row, image_path: null }).imageUrl).toBeNull();

    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect(toProject(row).imageUrl).toBeNull();
  });

  it("adds the published flag for admins", () => {
    expect(toAdminProject(row)).toEqual({ ...toProject(row), published: false });
  });
});

describe("testimonial mappers", () => {
  const row = buildTestimonial({ name: "Sam", role: null, quote: "Great.", published: true });

  it("maps public and admin shapes", () => {
    expect(toTestimonial(row)).toEqual({ id: row.id, name: "Sam", role: null, quote: "Great." });
    expect(toAdminTestimonial(row)).toEqual({ ...toTestimonial(row), published: true });
  });
});

describe("toSubmission", () => {
  it("camel-cases the row and drops the IP hash", () => {
    const row = buildSubmission({ company: "Bakery LLC", budget_range: "3k-10k", ip_hash: "a".repeat(64) });

    const submission = toSubmission(row);

    expect(submission).toEqual({
      id: row.id,
      name: row.name,
      email: row.email,
      company: "Bakery LLC",
      projectType: "website",
      budgetRange: "3k-10k",
      message: row.message,
      status: "new",
      createdAt: row.created_at,
    });
    expect(submission).not.toHaveProperty("ip_hash");
  });
});
