// @vitest-environment node
import { buildTestimonial } from "@test/fixtures";
import { formData } from "@test/form-data";
import { nextCache, RedirectError } from "@test/mocks/next";
import { db } from "@test/msw/db";
import { failTable } from "@test/msw/failures";
import { signInAs } from "@test/session";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireAdmin } from "@/lib/auth";
import { reportError } from "@/lib/report-error";
import type { FormState } from "@/lib/types";
import {
  deleteTestimonial,
  moveTestimonial,
  saveTestimonial,
  setTestimonialPublished,
  type TestimonialField,
} from "./testimonials";

vi.mock("@/lib/auth", () => ({ requireAdmin: vi.fn() }));
vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }));

const IDLE: FormState<TestimonialField> = { status: "idle" };

const save = (fields: Parameters<typeof formData>[0] = {}) =>
  saveTestimonial(
    IDLE,
    formData({
      name: "Sam Baker",
      role: "Owner, Main Street Bakery",
      quote: "Orders doubled.",
      published: true,
      ...fields,
    }),
  );

function addTestimonial(overrides: Parameters<typeof buildTestimonial>[0] = {}) {
  const testimonial = buildTestimonial(overrides);
  db.testimonials.push(testimonial);
  return testimonial;
}

const byId = (id: string) => db.testimonials.find((row) => row.id === id);

beforeEach(() => {
  vi.mocked(requireAdmin).mockResolvedValue({ id: "admin", email: "jake@toomay.dev" });
  signInAs({ admin: true });
});

describe("admin access", () => {
  it.each([
    ["saveTestimonial", () => save()],
    ["deleteTestimonial", (id: string) => deleteTestimonial(id)],
    ["moveTestimonial", (id: string) => moveTestimonial(id, "up")],
    ["setTestimonialPublished", (id: string) => setTestimonialPublished(id, false)],
  ])("%s is blocked for non-admins", async (_name, action) => {
    const { id } = addTestimonial();
    vi.mocked(requireAdmin).mockRejectedValue(new RedirectError("/admin/login"));
    const before = structuredClone(db.testimonials);

    await expect(action(id)).rejects.toEqual(new RedirectError("/admin/login"));
    expect(db.testimonials).toEqual(before);
  });
});

describe("saveTestimonial", () => {
  it("adds a testimonial at the end of the list", async () => {
    addTestimonial({ sort_order: 4 });

    expect(await save()).toEqual({ status: "success", message: "Testimonial added." });

    expect(db.testimonials[1]).toMatchObject({
      name: "Sam Baker",
      role: "Owner, Main Street Bakery",
      quote: "Orders doubled.",
      published: true,
      sort_order: 5,
    });
    expect(nextCache.updateTag).toHaveBeenCalledWith("testimonials");
  });

  it("updates an existing testimonial", async () => {
    const { id } = addTestimonial({ published: true });

    expect(await save({ id, role: "", published: false })).toEqual({
      status: "success",
      message: "Testimonial updated.",
    });
    expect(byId(id)).toMatchObject({ name: "Sam Baker", role: null, published: false });
  });

  it("rejects a malformed id", async () => {
    expect(await save({ id: "42" })).toEqual({ status: "error", message: "Invalid testimonial id." });
  });

  it("returns field errors", async () => {
    expect(await saveTestimonial(IDLE, new FormData())).toEqual({
      status: "error",
      message: "Please fix the highlighted fields.",
      errors: { name: "Name is required.", quote: "Quote is required." },
    });
    expect(db.testimonials).toHaveLength(0);
  });

  it("reports database errors", async () => {
    const message = failTable("post", "testimonials");

    expect(await save()).toEqual({
      status: "error",
      message: "Couldn't save the testimonial. Please try again.",
    });
    expect(reportError).toHaveBeenCalledWith(expect.objectContaining({ message }), {
      message: "Failed to save testimonial",
    });
    expect(nextCache.updateTag).not.toHaveBeenCalled();
  });
});

describe("deleteTestimonial", () => {
  it("deletes the testimonial", async () => {
    const { id } = addTestimonial();

    await deleteTestimonial(id);

    expect(db.testimonials).toHaveLength(0);
    expect(nextCache.updateTag).toHaveBeenCalledWith("testimonials");
  });

  it("throws when the delete fails", async () => {
    const { id } = addTestimonial();
    const message = failTable("delete", "testimonials");

    await expect(deleteTestimonial(id)).rejects.toThrow(`Failed to delete testimonial: ${message}`);
  });
});

describe("moveTestimonial", () => {
  it("moves the testimonial", async () => {
    const first = addTestimonial({ sort_order: 0 });
    const second = addTestimonial({ sort_order: 1 });

    await moveTestimonial(second.id, "up");

    expect(byId(second.id)?.sort_order).toBe(0);
    expect(byId(first.id)?.sort_order).toBe(1);
    expect(nextCache.updateTag).toHaveBeenCalledWith("testimonials");
  });
});

describe("setTestimonialPublished", () => {
  it("updates the published flag", async () => {
    const { id } = addTestimonial({ published: true });

    await setTestimonialPublished(id, false);

    expect(byId(id)?.published).toBe(false);
    expect(nextCache.updateTag).toHaveBeenCalledWith("testimonials");
  });

  it("throws when the update fails", async () => {
    const { id } = addTestimonial();
    const message = failTable("patch", "testimonials");

    await expect(setTestimonialPublished(id, false)).rejects.toThrow(
      `Failed to update testimonial: ${message}`,
    );
  });
});

describe("id validation", () => {
  it.each([
    ["deleteTestimonial", () => deleteTestimonial("42")],
    ["moveTestimonial", () => moveTestimonial("42", "down")],
    ["setTestimonialPublished", () => setTestimonialPublished("42", true)],
  ])("%s rejects a malformed id", async (_name, action) => {
    await expect(action()).rejects.toThrow("Invalid testimonial id.");
  });
});
