// @vitest-environment node
import { buildProject, SEED_PROJECT } from "@test/fixtures";
import { fakeFile, formData } from "@test/form-data";
import { nextCache, RedirectError } from "@test/mocks/next";
import { db, resetDb, storageKey } from "@test/msw/db";
import { failStorage, failTable } from "@test/msw/failures";
import { signInAs } from "@test/session";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireAdmin } from "@/lib/auth";
import { reportError } from "@/lib/report-error";
import type { FormState } from "@/lib/types";
import {
  deleteProject,
  moveProject,
  saveProject,
  setProjectFeatured,
  setProjectPublished,
  type ProjectField,
} from "./projects";

vi.mock("@/lib/auth", () => ({ requireAdmin: vi.fn() }));
vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }));

const IDLE: FormState<ProjectField> = { status: "idle" };
const BUCKET = "project-images";
const LIST_REDIRECT = new RedirectError("/admin/projects");

type ProjectFields = Parameters<typeof formData>[0];

function save(fields: ProjectFields = {}) {
  return saveProject(
    IDLE,
    formData({
      title: "Bakery Ordering App",
      slug: "",
      summary: "Order-ahead for a local bakery.",
      description: "Case study.",
      tags: "Web app, Ordering",
      liveUrl: "",
      published: true,
      featured: false,
      ...fields,
    }),
  );
}

const projectBySlug = (slug: string) => db.projects.find((project) => project.slug === slug);
const storedPaths = () => [...db.storage.values()].map((object) => object.path);

function storeImage(path: string) {
  db.storage.set(storageKey(BUCKET, path), {
    bucket: BUCKET,
    path,
    contentType: "image/png",
    size: 10,
    createdAt: new Date().toISOString(),
  });
}

/** An existing project with a stored image. */
function existingProject() {
  const project = buildProject({ slug: "existing", image_path: "projects/old.png", sort_order: 1 });
  db.projects.push(project);
  storeImage("projects/old.png");
  return project;
}

beforeEach(() => {
  vi.mocked(requireAdmin).mockResolvedValue({ id: "admin", email: "jake@toomay.dev" });
  signInAs({ admin: true });
});

describe("admin access", () => {
  const id = SEED_PROJECT.id;

  it.each([
    ["saveProject", () => save()],
    ["deleteProject", () => deleteProject(id)],
    ["moveProject", () => moveProject(id, "down")],
    ["setProjectPublished", () => setProjectPublished(id, false)],
    ["setProjectFeatured", () => setProjectFeatured(id, false)],
  ])("%s is blocked for non-admins", async (_name, action) => {
    vi.mocked(requireAdmin).mockRejectedValue(new RedirectError("/admin/login"));
    const before = structuredClone(db.projects);

    await expect(action()).rejects.toEqual(new RedirectError("/admin/login"));
    expect(db.projects).toEqual(before);
    expect(nextCache.updateTag).not.toHaveBeenCalled();
  });
});

describe("saveProject validation", () => {
  it("rejects a malformed id", async () => {
    expect(await save({ id: "42" })).toEqual({ status: "error", message: "Invalid project id." });
  });

  it("returns field errors", async () => {
    const result = await save({ title: "", liveUrl: "not a url", slug: "Bad Slug" });

    expect(result).toEqual({
      status: "error",
      message: "Please fix the highlighted fields.",
      errors: {
        title: "Title is required.",
        slug: "Use lowercase letters, numbers and single hyphens only.",
        liveUrl: "Enter a full URL starting with https://",
      },
    });
  });

  it("treats missing fields as empty", async () => {
    const result = await saveProject(IDLE, new FormData());
    expect(result.errors).toEqual({ title: "Title is required." });
  });

  it.each([
    ["an unsupported type", fakeFile("doc.pdf", "application/pdf"), "Use a PNG, JPEG, WebP or AVIF image."],
    [
      "a file over 5 MB",
      fakeFile("huge.png", "image/png", 5 * 1024 * 1024 + 1),
      "Images must be 5 MB or smaller.",
    ],
  ])("rejects %s", async (_label, image, message) => {
    expect(await save({ image })).toEqual({ status: "error", message, errors: { image: message } });
    expect(db.storage.size).toBe(0);
  });

  it("asks for a slug when the title has nothing to build one from", async () => {
    expect(await save({ title: "!!!" })).toEqual({
      status: "error",
      message: "Please fix the highlighted fields.",
      errors: { slug: "Add a slug: the title has no letters or numbers to build one from." },
    });
  });
});

describe("creating a project", () => {
  it("builds the slug from the title and adds it to the end of the list", async () => {
    await expect(save({ featured: true, liveUrl: "https://bakery.example" })).rejects.toEqual(LIST_REDIRECT);

    expect(projectBySlug("bakery-ordering-app")).toMatchObject({
      title: "Bakery Ordering App",
      summary: "Order-ahead for a local bakery.",
      tags: ["Web app", "Ordering"],
      live_url: "https://bakery.example",
      featured: true,
      published: true,
      image_path: null,
      sort_order: SEED_PROJECT.sort_order + 1,
    });
    expect(nextCache.updateTag).toHaveBeenCalledWith("projects");
  });

  it("uses an explicit slug and unchecked boxes as false", async () => {
    await expect(save({ slug: "custom-slug", published: false })).rejects.toEqual(LIST_REDIRECT);
    expect(projectBySlug("custom-slug")).toMatchObject({ published: false, featured: false });
  });

  it("starts sort_order at 0 for the first project", async () => {
    resetDb({ empty: true });
    signInAs({ admin: true });

    await expect(save()).rejects.toEqual(LIST_REDIRECT);
    expect(db.projects[0].sort_order).toBe(0);
  });

  it.each([
    ["image/png", "png"],
    ["image/jpeg", "jpg"],
    ["image/webp", "webp"],
    ["image/avif", "avif"],
  ])("uploads a %s image under a unique .%s name", async (type, extension) => {
    await expect(save({ image: fakeFile("shot", type) })).rejects.toEqual(LIST_REDIRECT);

    const { image_path } = projectBySlug("bakery-ordering-app")!;
    expect(image_path).toMatch(new RegExp(`^projects/[0-9a-f-]{36}\\.${extension}$`));
    expect(storedPaths()).toEqual([image_path]);
  });

  it("ignores an empty file input", async () => {
    await expect(save({ image: fakeFile("", "application/octet-stream", 0) })).rejects.toEqual(LIST_REDIRECT);
    expect(db.storage.size).toBe(0);
  });

  it("reports a duplicate slug on the field and removes the uploaded image", async () => {
    const result = await save({ slug: SEED_PROJECT.slug, image: fakeFile("a.png", "image/png") });

    expect(result).toEqual({
      status: "error",
      message: "Please fix the highlighted fields.",
      errors: { slug: "Another project already uses this slug." },
    });
    expect(db.projects).toHaveLength(1);
    expect(db.storage.size).toBe(0);
    expect(reportError).not.toHaveBeenCalled();
  });

  it("stops when the image upload fails", async () => {
    const message = failStorage("post");

    expect(await save({ image: fakeFile("a.png", "image/png") })).toEqual({
      status: "error",
      message: "Image upload failed. Please try again.",
    });
    expect(db.projects).toHaveLength(1);
    expect(reportError).toHaveBeenCalledWith(expect.objectContaining({ message }), {
      message: "Image upload failed",
    });
  });

  it("reports other database errors and cleans up the upload", async () => {
    const message = failTable("post", "projects");

    expect(await save({ image: fakeFile("a.png", "image/png") })).toEqual({
      status: "error",
      message: "Couldn't save the project. Please try again.",
    });
    expect(db.storage.size).toBe(0);
    expect(reportError).toHaveBeenCalledWith(expect.objectContaining({ message }), {
      message: "Failed to save project",
    });
  });

  it("reports a database error without an upload to clean up", async () => {
    failTable("post", "projects");

    expect(await save()).toMatchObject({ message: "Couldn't save the project. Please try again." });
    expect(db.storage.size).toBe(0);
  });
});

describe("updating a project", () => {
  it("saves the fields and keeps the current image", async () => {
    const project = existingProject();

    await expect(save({ id: project.id, slug: "renamed", title: "Renamed" })).rejects.toEqual(LIST_REDIRECT);

    expect(db.projects.find((row) => row.id === project.id)).toMatchObject({
      slug: "renamed",
      title: "Renamed",
      image_path: "projects/old.png",
      sort_order: 1,
    });
    expect(storedPaths()).toEqual(["projects/old.png"]);
    expect(nextCache.updateTag).toHaveBeenCalledWith("projects");
  });

  it("fails when the project was deleted meanwhile", async () => {
    expect(await save({ id: crypto.randomUUID() })).toEqual({
      status: "error",
      message: "That project no longer exists.",
    });
  });

  it("replaces the image and deletes the old file", async () => {
    const project = existingProject();

    await expect(save({ id: project.id, image: fakeFile("new.webp", "image/webp") })).rejects.toEqual(
      LIST_REDIRECT,
    );

    const { image_path } = db.projects.find((row) => row.id === project.id)!;
    expect(image_path).toMatch(/^projects\/.+\.webp$/);
    expect(storedPaths()).toEqual([image_path]);
  });

  it("removes the image when asked", async () => {
    const project = existingProject();

    await expect(save({ id: project.id, removeImage: true })).rejects.toEqual(LIST_REDIRECT);

    expect(db.projects.find((row) => row.id === project.id)?.image_path).toBeNull();
    expect(db.storage.size).toBe(0);
  });

  it("still saves when the old image can't be deleted", async () => {
    const project = existingProject();
    const message = failStorage("delete");

    await expect(save({ id: project.id, removeImage: true })).rejects.toEqual(LIST_REDIRECT);

    expect(db.projects.find((row) => row.id === project.id)?.image_path).toBeNull();
    expect(reportError).toHaveBeenCalledWith(expect.objectContaining({ message }), {
      message: "Failed to remove image",
      path: "projects/old.png",
    });
  });

  it("keeps the old image when the update fails", async () => {
    const project = existingProject();
    failTable("patch", "projects");

    expect(await save({ id: project.id, image: fakeFile("new.png", "image/png") })).toMatchObject({
      status: "error",
    });
    expect(storedPaths()).toEqual(["projects/old.png"]);
  });
});

describe("deleteProject", () => {
  it("deletes the project and its image", async () => {
    const project = existingProject();

    await expect(deleteProject(project.id)).rejects.toEqual(LIST_REDIRECT);

    expect(db.projects.some((row) => row.id === project.id)).toBe(false);
    expect(db.storage.size).toBe(0);
    expect(nextCache.updateTag).toHaveBeenCalledWith("projects");
  });

  it("deletes a project without an image", async () => {
    await expect(deleteProject(SEED_PROJECT.id)).rejects.toEqual(LIST_REDIRECT);
    expect(db.projects).toHaveLength(0);
  });

  it("rejects a malformed id", async () => {
    await expect(deleteProject("42")).rejects.toThrow("Invalid project id.");
  });

  it("throws when the delete fails", async () => {
    const message = failTable("delete", "projects");
    await expect(deleteProject(SEED_PROJECT.id)).rejects.toThrow(`Failed to delete project: ${message}`);
  });
});

describe("moveProject", () => {
  it("moves the project and refreshes the cache", async () => {
    const project = existingProject();

    await moveProject(project.id, "up");

    expect(db.projects.find((row) => row.id === project.id)?.sort_order).toBe(0);
    expect(db.projects.find((row) => row.id === SEED_PROJECT.id)?.sort_order).toBe(1);
    expect(nextCache.updateTag).toHaveBeenCalledWith("projects");
  });

  it("rejects a malformed id", async () => {
    await expect(moveProject("42", "up")).rejects.toThrow("Invalid project id.");
  });
});

describe.each([
  ["setProjectPublished", setProjectPublished, "published"],
  ["setProjectFeatured", setProjectFeatured, "featured"],
] as const)("%s", (_name, setFlag, column) => {
  it(`updates ${column} and refreshes the cache`, async () => {
    await setFlag(SEED_PROJECT.id, false);

    expect(db.projects[0][column]).toBe(false);
    expect(nextCache.updateTag).toHaveBeenCalledWith("projects");
  });

  it("rejects a malformed id", async () => {
    await expect(setFlag("42", true)).rejects.toThrow("Invalid project id.");
  });

  it("throws when the update fails", async () => {
    const message = failTable("patch", "projects");
    await expect(setFlag(SEED_PROJECT.id, true)).rejects.toThrow(`Failed to update project: ${message}`);
  });
});
