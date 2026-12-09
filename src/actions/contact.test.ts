// @vitest-environment node
import { createHash } from "node:crypto";
import { formData } from "@test/form-data";
import { runAfterTasks, setRequestHeaders } from "@test/mocks/next";
import { db } from "@test/msw/db";
import { failResend, failRpc } from "@test/msw/failures";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { reportError } from "@/lib/report-error";
import type { ContactState } from "@/lib/types";
import { submitContact } from "./contact";

vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }));

const IDLE: ContactState = { status: "idle" };
const SUCCESS = { status: "success", message: "Thanks! Jake will reply within 1 business day." };
const FAILURE = {
  status: "error",
  message: "Something went wrong sending your message. Please email jake@toomay.dev instead.",
};

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");

/** A valid submission from a person who took 10 seconds to fill in the form. */
function contactForm(overrides: Record<string, string | undefined> = {}) {
  return formData({
    name: "Ada Lovelace",
    email: " ada@example.com ",
    projectType: "web-app",
    budget: "10k-25k",
    message: "I need an ordering app for my bakery.",
    website: "",
    startedAt: String(Date.now() - 10_000),
    ...overrides,
  });
}

const submit = (overrides?: Record<string, string | undefined>) =>
  submitContact(IDLE, contactForm(overrides));

beforeEach(() => {
  setRequestHeaders({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" });
});

describe("spam protection", () => {
  it("pretends a honeypot submission worked without saving it", async () => {
    expect(await submit({ website: "https://spam.example" })).toEqual(SUCCESS);
    expect(db.contact_submissions).toHaveLength(0);
  });

  it.each([
    ["submitted under 3 seconds", String(Date.now() - 1_000)],
    ["with a garbage start time", "soon"],
  ])("rejects a form %s", async (_label, startedAt) => {
    const result = await submit({ startedAt });

    expect(result).toEqual({
      status: "error",
      message: "That was quick! Give your message a once-over, then send it again.",
    });
    expect(db.contact_submissions).toHaveLength(0);
  });

  // Documents current behavior: without JavaScript the hidden start time stays empty,
  // and Number("") is 0, so the timing check is skipped (honeypot + rate limit still apply).
  it.each([
    ["empty", ""],
    ["missing", undefined],
  ])("does not time a form whose start time is %s", async (_label, startedAt) => {
    expect(await submit({ startedAt })).toEqual(SUCCESS);
  });
});

describe("validation", () => {
  it("returns an error per invalid field", async () => {
    const result = await submit({ name: "", email: "nope", projectType: "rocket", message: "hi" });

    expect(result).toEqual({
      status: "error",
      message: "Please fix the highlighted fields.",
      errors: {
        name: "Name is required.",
        email: "Please enter a valid email address.",
        projectType: "Please choose a project type.",
        message: "Tell me a little more (at least 10 characters).",
      },
    });
    expect(db.contact_submissions).toHaveLength(0);
  });

  it("treats missing fields as empty", async () => {
    const result = await submitContact(IDLE, formData({ startedAt: String(Date.now() - 10_000) }));
    expect(result.errors).toMatchObject({ name: "Name is required.", projectType: expect.any(String) });
  });
});

describe("a valid submission", () => {
  it("is saved through submit_contact", async () => {
    expect(await submit()).toEqual(SUCCESS);

    expect(db.contact_submissions).toEqual([
      expect.objectContaining({
        name: "Ada Lovelace",
        email: "ada@example.com",
        project_type: "web-app",
        budget_range: "10k-25k",
        message: "I need an ordering app for my bakery.",
        company: null,
        status: "new",
      }),
    ]);
  });

  it("stores no budget when none was chosen", async () => {
    await submit({ budget: "" });
    expect(db.contact_submissions[0].budget_range).toBeNull();
  });

  it("stores a salted hash of the client IP, never the IP itself", async () => {
    await submit();

    const [row] = db.contact_submissions;
    expect(row.ip_hash).toBe(sha256("203.0.113.7test-salt"));
    expect(row.ip_hash).not.toBe(sha256("203.0.113.7"));
    expect(JSON.stringify(row)).not.toContain("203.0.113.7");
  });

  it.each([
    ["x-real-ip when there's no x-forwarded-for", { "x-real-ip": "198.51.100.2" }, "198.51.100.2"],
    ["'unknown' when no IP header is present", {}, "unknown"],
  ])("falls back to %s", async (_label, headers, ip) => {
    setRequestHeaders(headers);
    await submit();
    expect(db.contact_submissions[0].ip_hash).toBe(sha256(`${ip}test-salt`));
  });
});

describe("rate limiting", () => {
  it("allows 3 messages per visitor, then asks them to wait", async () => {
    for (let i = 0; i < 3; i++) expect(await submit()).toEqual(SUCCESS);

    expect(await submit()).toEqual({
      status: "error",
      message: "You've sent a few messages already — please try again in a few minutes.",
    });
    expect(db.contact_submissions).toHaveLength(3);
  });

  it("counts each visitor separately", async () => {
    for (let i = 0; i < 3; i++) await submit();
    setRequestHeaders({ "x-forwarded-for": "198.51.100.9" });

    expect(await submit()).toEqual(SUCCESS);
  });
});

describe("email notification", () => {
  it("emails Jake after the response is sent, linking to the saved message", async () => {
    expect(await submit()).toEqual(SUCCESS);
    // Queued with after(), not sent while the visitor waits.
    expect(db.emails).toHaveLength(0);

    await runAfterTasks();

    const [row] = db.contact_submissions;
    expect(db.emails).toEqual([
      expect.objectContaining({
        to: ["jake@toomay.dev"],
        reply_to: "ada@example.com",
        subject: "New inquiry from Ada Lovelace: Web app",
        html: expect.stringContaining(`/admin/inbox/${row.id}`),
      }),
    ]);
  });

  it.each([
    ["a honeypot submission", { website: "https://spam.example" }],
    ["a form sent too quickly", { startedAt: String(Date.now() - 1_000) }],
    ["an invalid form", { email: "nope" }],
  ])("is not sent for %s", async (_label, overrides) => {
    await submit(overrides);
    await runAfterTasks();
    expect(db.emails).toHaveLength(0);
  });

  it("is not sent when the visitor is rate limited", async () => {
    for (let i = 0; i < 4; i++) await submit();
    await runAfterTasks();
    expect(db.emails).toHaveLength(3);
  });

  it("is not sent when saving fails", async () => {
    failRpc("submit_contact");
    await submit();
    await runAfterTasks();
    expect(db.emails).toHaveLength(0);
  });

  it("still thanks the visitor when the email can't be sent", async () => {
    const message = failResend();

    expect(await submit()).toEqual(SUCCESS);
    await runAfterTasks();

    expect(db.contact_submissions).toHaveLength(1);
    expect(reportError).toHaveBeenCalledWith(
      expect.objectContaining({ message }),
      expect.objectContaining({ message: "Contact notification email failed" }),
      { level: "warn" },
    );
  });
});

describe("failures", () => {
  it.each([
    ["IP_HASH_SALT is missing", "IP_HASH_SALT"],
    ["Supabase isn't configured", "NEXT_PUBLIC_SUPABASE_URL"],
  ])("fails safely when %s", async (_label, variable) => {
    vi.stubEnv(variable, "");

    expect(await submit()).toEqual(FAILURE);
    expect(reportError).toHaveBeenCalledWith(
      new Error("Contact form is misconfigured: check Supabase env vars and IP_HASH_SALT."),
    );
    expect(db.contact_submissions).toHaveLength(0);
  });

  it("reports unexpected database errors", async () => {
    const message = failRpc("submit_contact");

    expect(await submit()).toEqual(FAILURE);
    expect(reportError).toHaveBeenCalledWith(expect.objectContaining({ message }), {
      message: "submit_contact failed",
    });
  });
});
