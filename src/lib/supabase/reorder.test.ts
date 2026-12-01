// @vitest-environment node
import { buildProject, buildTestimonial } from "@test/fixtures";
import { db, resetDb } from "@test/msw/db";
import { failTable } from "@test/msw/failures";
import { signInAs } from "@test/session";
import { beforeEach, describe, expect, it } from "vitest";
import { moveRow, nextSortOrder } from "./reorder";
import { createClient } from "./server";

const order = () =>
  [...db.projects].sort((a, b) => a.sort_order - b.sort_order).map((project) => project.slug);

beforeEach(() => {
  resetDb({ empty: true });
  signInAs({ admin: true });
});

describe("moveRow", () => {
  beforeEach(() => {
    db.projects.push(
      buildProject({ slug: "a", sort_order: 0 }),
      buildProject({ slug: "b", sort_order: 5 }),
      buildProject({ slug: "c", sort_order: 9 }),
    );
  });

  const idOf = (slug: string) => db.projects.find((project) => project.slug === slug)!.id;

  it("moves a row up and renumbers sort_order as 0..n-1", async () => {
    await moveRow(await createClient(), "projects", idOf("c"), "up");

    expect(order()).toEqual(["a", "c", "b"]);
    expect(db.projects.map((project) => [project.slug, project.sort_order])).toEqual([
      ["a", 0],
      ["b", 2],
      ["c", 1],
    ]);
  });

  it("moves a row down", async () => {
    await moveRow(await createClient(), "projects", idOf("a"), "down");
    expect(order()).toEqual(["b", "a", "c"]);
  });

  it("breaks sort_order ties by creation time", async () => {
    resetDb({ empty: true });
    db.projects.push(
      buildProject({ slug: "newer", sort_order: 0, created_at: "2026-02-01T00:00:00Z" }),
      buildProject({ slug: "older", sort_order: 0, created_at: "2026-01-01T00:00:00Z" }),
    );

    await moveRow(await createClient(), "projects", idOf("newer"), "up");

    expect(order()).toEqual(["newer", "older"]);
  });

  it.each([
    ["the first row up", "a", "up"],
    ["the last row down", "c", "down"],
  ] as const)("does nothing when moving %s", async (_label, slug, direction) => {
    const before = structuredClone(db.projects);
    await moveRow(await createClient(), "projects", idOf(slug), direction);
    expect(db.projects).toEqual(before);
  });

  it("does nothing for an unknown id", async () => {
    const before = structuredClone(db.projects);
    await moveRow(await createClient(), "projects", crypto.randomUUID(), "up");
    expect(db.projects).toEqual(before);
  });

  it("works on testimonials too", async () => {
    db.testimonials.push(
      buildTestimonial({ name: "x", sort_order: 0 }),
      buildTestimonial({ name: "y", sort_order: 1 }),
    );
    const y = db.testimonials[1];

    await moveRow(await createClient(), "testimonials", y.id, "up");

    expect(db.testimonials.find((row) => row.id === y.id)?.sort_order).toBe(0);
  });

  it("throws when the rows can't be loaded", async () => {
    const message = failTable("get", "projects");
    await expect(moveRow(await createClient(), "projects", idOf("b"), "up")).rejects.toThrow(
      `Failed to load projects: ${message}`,
    );
  });

  it("throws when an update fails", async () => {
    const message = failTable("patch", "projects");
    await expect(moveRow(await createClient(), "projects", idOf("b"), "up")).rejects.toThrow(
      `Failed to reorder projects: ${message}`,
    );
  });
});

describe("nextSortOrder", () => {
  it("is 0 for an empty table", async () => {
    expect(await nextSortOrder(await createClient(), "projects")).toBe(0);
  });

  it("is one past the highest sort_order", async () => {
    db.testimonials.push(buildTestimonial({ sort_order: 3 }), buildTestimonial({ sort_order: 7 }));
    expect(await nextSortOrder(await createClient(), "testimonials")).toBe(8);
  });
});
