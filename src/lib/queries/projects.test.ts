// @vitest-environment node
import { buildProject, SEED_PROJECT } from "@test/fixtures";
import { nextCache } from "@test/mocks/next";
import { db, resetDb } from "@test/msw/db";
import { failTable } from "@test/msw/failures";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { reportError } from "@/lib/report-error";
import { getFeaturedProjects, getProjectBySlug, getPublishedProjects } from "./projects";

vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }));

const OLDER = "2026-01-01T00:00:00.000Z";
const NEWER = "2026-02-01T00:00:00.000Z";

function seed() {
  resetDb({ empty: true });
  db.projects.push(
    buildProject({ slug: "third", sort_order: 2, featured: true }),
    buildProject({ slug: "first-b", sort_order: 0, created_at: NEWER }),
    buildProject({ slug: "first-a", sort_order: 0, created_at: OLDER, image_path: "projects/a.png" }),
    buildProject({ slug: "draft", sort_order: 1, published: false, featured: true }),
  );
}

describe("getPublishedProjects", () => {
  beforeEach(seed);

  it("returns published projects ordered by sort_order, then age", async () => {
    const projects = await getPublishedProjects();
    expect(projects.map((project) => project.slug)).toEqual(["first-a", "first-b", "third"]);
  });

  it("builds public image URLs", async () => {
    const [first] = await getPublishedProjects();
    expect(first.imageUrl).toBe(
      "http://supabase.test/storage/v1/object/public/project-images/projects/a.png",
    );
  });

  it("is tagged for cache invalidation", async () => {
    await getPublishedProjects();
    expect(nextCache.cacheTag).toHaveBeenCalledWith("projects");
    expect(nextCache.cacheLife).toHaveBeenCalledWith("hours");
  });

  it("returns the seeded sample project by default", async () => {
    resetDb();
    expect(await getPublishedProjects()).toEqual([
      expect.objectContaining({ id: SEED_PROJECT.id, slug: SEED_PROJECT.slug, featured: true }),
    ]);
  });
});

describe("getFeaturedProjects", () => {
  beforeEach(seed);

  it("returns only published, featured projects", async () => {
    const projects = await getFeaturedProjects();
    expect(projects.map((project) => project.slug)).toEqual(["third"]);
  });
});

describe("getProjectBySlug", () => {
  beforeEach(seed);

  it("finds a published project", async () => {
    expect(await getProjectBySlug("third")).toMatchObject({ slug: "third", featured: true });
  });

  it.each(["draft", "missing"])("returns null for %s", async (slug) => {
    expect(await getProjectBySlug(slug)).toBeNull();
  });

  it("caches a successful lookup for hours", async () => {
    await getProjectBySlug("third");
    expect(nextCache.cacheTag).toHaveBeenCalledWith("projects");
    expect(nextCache.cacheLife).toHaveBeenCalledWith("hours");
  });
});

describe("when Supabase fails", () => {
  it.each([
    ["getPublishedProjects", () => getPublishedProjects()],
    ["getFeaturedProjects", () => getFeaturedProjects()],
  ])("%s degrades to an empty list and reports the error", async (_name, load) => {
    const message = failTable("get", "projects");

    expect(await load()).toEqual([]);
    expect(reportError).toHaveBeenCalledWith(
      expect.objectContaining({ message }),
      { message: "Failed to load projects" },
      { level: "warn" },
    );
  });

  it.each([
    ["getPublishedProjects", () => getPublishedProjects()],
    ["getFeaturedProjects", () => getFeaturedProjects()],
  ])("%s caches a failure for minutes, not hours", async (_name, load) => {
    failTable("get", "projects");

    await load();

    expect(nextCache.cacheLife).toHaveBeenCalledWith("minutes");
    expect(nextCache.cacheLife).not.toHaveBeenCalledWith("hours");
  });

  it("getProjectBySlug degrades to null and reports the slug", async () => {
    const message = failTable("get", "projects");

    expect(await getProjectBySlug("third")).toBeNull();
    expect(reportError).toHaveBeenCalledWith(
      expect.objectContaining({ message }),
      { message: "Failed to load project", slug: "third" },
      { level: "warn" },
    );
    expect(nextCache.cacheLife).toHaveBeenCalledWith("minutes");
    expect(nextCache.cacheLife).not.toHaveBeenCalledWith("hours");
  });
});

describe("when Supabase isn't configured", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", ""));

  it("returns empty results without calling the network", async () => {
    expect(await getPublishedProjects()).toEqual([]);
    expect(await getFeaturedProjects()).toEqual([]);
    expect(await getProjectBySlug(SEED_PROJECT.slug)).toBeNull();
    expect(reportError).not.toHaveBeenCalled();
  });
});
