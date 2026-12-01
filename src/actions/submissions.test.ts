// @vitest-environment node
import { buildSubmission } from "@test/fixtures";
import { nextCache, RedirectError } from "@test/mocks/next";
import { db } from "@test/msw/db";
import { failTable } from "@test/msw/failures";
import { signInAs } from "@test/session";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireAdmin } from "@/lib/auth";
import type { SubmissionStatus } from "@/lib/types";
import {
  archiveSubmission,
  deleteSubmission,
  markSubmissionRead,
  markSubmissionUnread,
  restoreSubmission,
} from "./submissions";

vi.mock("@/lib/auth", () => ({ requireAdmin: vi.fn() }));

function addSubmission(status: SubmissionStatus = "new") {
  const submission = buildSubmission({ status });
  db.contact_submissions.push(submission);
  return submission;
}

const statusOf = (id: string) => db.contact_submissions.find((row) => row.id === id)?.status;

beforeEach(() => {
  vi.mocked(requireAdmin).mockResolvedValue({ id: "admin", email: "jake@toomay.dev" });
  signInAs({ admin: true });
});

describe("admin access", () => {
  it.each([
    ["archiveSubmission", archiveSubmission],
    ["restoreSubmission", restoreSubmission],
    ["markSubmissionUnread", markSubmissionUnread],
    ["markSubmissionRead", markSubmissionRead],
    ["deleteSubmission", deleteSubmission],
  ])("%s is blocked for non-admins", async (_name, action) => {
    vi.mocked(requireAdmin).mockRejectedValue(new RedirectError("/admin/login"));
    const { id } = addSubmission("new");

    await expect(action(id)).rejects.toEqual(new RedirectError("/admin/login"));
    expect(statusOf(id)).toBe("new");
  });
});

describe("status changes", () => {
  it("archives a submission and refreshes the page", async () => {
    const { id } = addSubmission("read");

    await archiveSubmission(id);

    expect(statusOf(id)).toBe("archived");
    expect(nextCache.refresh).toHaveBeenCalled();
  });

  it("restores an archived submission as read", async () => {
    const { id } = addSubmission("archived");

    await restoreSubmission(id);

    expect(statusOf(id)).toBe("read");
    expect(nextCache.refresh).toHaveBeenCalled();
  });

  it("marks a submission unread and returns to the inbox", async () => {
    const { id } = addSubmission("read");

    await expect(markSubmissionUnread(id)).rejects.toEqual(new RedirectError("/admin"));
    expect(statusOf(id)).toBe("new");
  });

  it.each([
    ["archiveSubmission", archiveSubmission],
    ["restoreSubmission", restoreSubmission],
    ["markSubmissionUnread", markSubmissionUnread],
  ])("%s rejects a malformed id", async (_name, action) => {
    await expect(action("42")).rejects.toThrow("Invalid submission id.");
  });

  it("throws when the update fails", async () => {
    const { id } = addSubmission("read");
    const message = failTable("patch", "contact_submissions");

    await expect(archiveSubmission(id)).rejects.toThrow(`Failed to update submission: ${message}`);
    expect(nextCache.refresh).not.toHaveBeenCalled();
  });
});

describe("markSubmissionRead", () => {
  it("marks a new submission read and refreshes the badge", async () => {
    const { id } = addSubmission("new");

    await markSubmissionRead(id);

    expect(statusOf(id)).toBe("read");
    expect(nextCache.refresh).toHaveBeenCalled();
  });

  it.each(["read", "archived"] as const)("leaves a %s submission alone", async (status) => {
    const { id } = addSubmission(status);

    await markSubmissionRead(id);

    expect(statusOf(id)).toBe(status);
    expect(nextCache.refresh).not.toHaveBeenCalled();
  });

  it("ignores a malformed id", async () => {
    await expect(markSubmissionRead("42")).resolves.toBeUndefined();
    expect(nextCache.refresh).not.toHaveBeenCalled();
  });
});

describe("deleteSubmission", () => {
  it("deletes the submission and returns to the inbox", async () => {
    const { id } = addSubmission();

    await expect(deleteSubmission(id)).rejects.toEqual(new RedirectError("/admin"));
    expect(db.contact_submissions).toHaveLength(0);
  });

  it("rejects a malformed id", async () => {
    await expect(deleteSubmission("42")).rejects.toThrow("Invalid submission id.");
  });

  it("throws when the delete fails", async () => {
    const { id } = addSubmission();
    const message = failTable("delete", "contact_submissions");

    await expect(deleteSubmission(id)).rejects.toThrow(`Failed to delete submission: ${message}`);
    expect(db.contact_submissions).toHaveLength(1);
  });
});
