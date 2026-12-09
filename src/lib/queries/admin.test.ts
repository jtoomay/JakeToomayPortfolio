// @vitest-environment node
import { buildProject, buildSubmission, buildTestimonial } from "@test/fixtures";
import { RedirectError } from "@test/mocks/next";
import { db, resetDb } from "@test/msw/db";
import { failTable } from "@test/msw/failures";
import { server } from "@test/msw/server";
import { http, HttpResponse } from "msw";
import { signInAs } from "@test/session";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireAdmin } from "@/lib/auth";
import {
  countNewSubmissions,
  getProject,
  getSubmission,
  listProjects,
  listSubmissions,
  listTestimonials,
} from "./admin";

vi.mock("@/lib/auth", () => ({ requireAdmin: vi.fn() }));

const at = (minute: number) => new Date(Date.UTC(2026, 11, 1, 12, minute)).toISOString();

beforeEach(() => {
  resetDb({ empty: true });
  vi.mocked(requireAdmin).mockResolvedValue({ id: "admin", email: "jake@toomay.dev" });
  signInAs({ admin: true });
});

describe("submissions", () => {
  beforeEach(() => {
    db.contact_submissions.push(
      buildSubmission({ name: "Old new", status: "new", created_at: at(1) }),
      buildSubmission({ name: "Read", status: "read", created_at: at(2) }),
      buildSubmission({ name: "Archived", status: "archived", created_at: at(3) }),
      buildSubmission({ name: "Latest new", status: "new", created_at: at(4) }),
    );
  });

  it("counts new submissions", async () => {
    expect(await countNewSubmissions()).toBe(2);
  });

  it("counts 0 when PostgREST returns no count", async () => {
    server.use(http.head("*/rest/v1/contact_submissions", () => new HttpResponse(null, { status: 200 })));
    expect(await countNewSubmissions()).toBe(0);
  });

  it("lists the inbox newest first, without archived messages", async () => {
    const inbox = await listSubmissions("inbox");
    expect(inbox.map((submission) => submission.name)).toEqual(["Latest new", "Read", "Old new"]);
  });

  it.each([
    ["archived", ["Archived"]],
    ["new", ["Latest new", "Old new"]],
    ["read", ["Read"]],
  ] as const)("filters by status %s", async (status, names) => {
    const submissions = await listSubmissions(status);
    expect(submissions.map((submission) => submission.name)).toEqual(names);
  });

  it("gets one submission by id, or null", async () => {
    const [row] = db.contact_submissions;
    expect(await getSubmission(row.id)).toMatchObject({ id: row.id, name: "Old new" });
    expect(await getSubmission(crypto.randomUUID())).toBeNull();
  });
});

describe("projects", () => {
  it("lists every project, drafts included, in sort order", async () => {
    db.projects.push(
      buildProject({ slug: "b", sort_order: 1 }),
      buildProject({ slug: "draft", sort_order: 0, published: false }),
    );

    const projects = await listProjects();

    expect(projects.map((project) => [project.slug, project.published])).toEqual([
      ["draft", false],
      ["b", true],
    ]);
  });

  it("gets one project by id, or null", async () => {
    const draft = buildProject({ published: false });
    db.projects.push(draft);

    expect(await getProject(draft.id)).toMatchObject({ id: draft.id, published: false });
    expect(await getProject(crypto.randomUUID())).toBeNull();
  });
});

describe("testimonials", () => {
  it("lists every testimonial, drafts included, in sort order", async () => {
    db.testimonials.push(
      buildTestimonial({ name: "Second", sort_order: 1 }),
      buildTestimonial({ name: "Draft first", sort_order: 0, published: false }),
    );

    const testimonials = await listTestimonials();

    expect(testimonials.map((testimonial) => testimonial.name)).toEqual(["Draft first", "Second"]);
  });
});

describe("errors", () => {
  it.each([
    [
      "countNewSubmissions",
      "head",
      "contact_submissions",
      () => countNewSubmissions(),
      "Failed to count submissions",
    ],
    [
      "listSubmissions",
      "get",
      "contact_submissions",
      () => listSubmissions("inbox"),
      "Failed to load submissions",
    ],
    [
      "getSubmission",
      "get",
      "contact_submissions",
      () => getSubmission(crypto.randomUUID()),
      "Failed to load submission",
    ],
    ["listProjects", "get", "projects", () => listProjects(), "Failed to load projects"],
    ["getProject", "get", "projects", () => getProject(crypto.randomUUID()), "Failed to load project"],
    ["listTestimonials", "get", "testimonials", () => listTestimonials(), "Failed to load testimonials"],
  ] as const)("%s throws when Supabase fails", async (_name, method, table, load, prefix) => {
    const message = failTable(method, table);
    // HEAD responses carry no body, so PostgREST's message can't reach the count error.
    await expect(load()).rejects.toThrow(method === "head" ? `${prefix}:` : `${prefix}: ${message}`);
  });
});

describe("access", () => {
  it.each([
    ["countNewSubmissions", () => countNewSubmissions()],
    ["listSubmissions", () => listSubmissions("inbox")],
    ["getSubmission", () => getSubmission(crypto.randomUUID())],
    ["listProjects", () => listProjects()],
    ["getProject", () => getProject(crypto.randomUUID())],
    ["listTestimonials", () => listTestimonials()],
  ])("%s requires an admin", async (_name, load) => {
    vi.mocked(requireAdmin).mockRejectedValue(new RedirectError("/admin/login"));
    await expect(load()).rejects.toBeInstanceOf(RedirectError);
  });
});
