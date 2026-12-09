// @vitest-environment node
import { db } from "@test/msw/db";
import { failResend } from "@test/msw/failures";
import { describe, expect, it, vi } from "vitest";
import { reportError } from "@/lib/report-error";
import type { ContactNotification } from "./contact-notification";
import { sendContactNotification } from "./send-contact-notification";

vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }));

const SUBMISSION: ContactNotification = {
  id: "6f1c2a52-8f4e-4d3a-9a51-2b7f0c1d9e11",
  name: "Ada Lovelace",
  email: "ada@example.com",
  projectType: "web-app",
  budget: null,
  message: "I need an ordering app for my bakery.",
  receivedAt: new Date("2026-12-09T20:14:00Z"),
};

describe("sendContactNotification", () => {
  it("emails Jake, with replies going to the visitor", async () => {
    await sendContactNotification(SUBMISSION);

    expect(db.emails).toEqual([
      expect.objectContaining({
        from: "Toomay Contact <onboarding@resend.dev>",
        to: ["jake@toomay.dev"],
        reply_to: "ada@example.com",
        subject: "New inquiry from Ada Lovelace: Web app",
        html: expect.stringContaining("I need an ordering app for my bakery."),
        text: expect.stringContaining("I need an ordering app for my bakery."),
      }),
    ]);
    expect(reportError).not.toHaveBeenCalled();
  });

  it("uses the configured sender and recipient", async () => {
    vi.stubEnv("CONTACT_NOTIFY_FROM", "Toomay Contact <contact@toomay.dev>");
    vi.stubEnv("CONTACT_NOTIFY_TO", "leads@toomay.dev");

    await sendContactNotification(SUBMISSION);

    expect(db.emails[0]).toMatchObject({
      from: "Toomay Contact <contact@toomay.dev>",
      to: ["leads@toomay.dev"],
    });
  });

  it("sends to RESEND_BASE_URL when set", async () => {
    vi.stubEnv("RESEND_BASE_URL", "http://mock.test/resend");
    const requests: string[] = [];
    const { server } = await import("@test/msw/server");
    const listener = ({ request }: { request: Request }) => requests.push(request.url);
    server.events.on("request:start", listener);

    await sendContactNotification(SUBMISSION);

    server.events.removeListener("request:start", listener);
    expect(requests).toEqual(["http://mock.test/resend/emails"]);
    expect(db.emails).toHaveLength(1);
  });

  it("does nothing until RESEND_API_KEY is set", async () => {
    vi.stubEnv("RESEND_API_KEY", "");

    await sendContactNotification(SUBMISSION);

    expect(db.emails).toHaveLength(0);
    expect(reportError).not.toHaveBeenCalled();
  });

  it("warns in production when RESEND_API_KEY is missing", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("NODE_ENV", "production");

    await sendContactNotification(SUBMISSION);

    expect(reportError).toHaveBeenCalledWith(
      new Error("RESEND_API_KEY is not set, so no email was sent"),
      { message: "Contact notification skipped" },
      { level: "warn" },
    );
  });

  it("reports a failed send as a warning instead of throwing", async () => {
    const message = failResend();

    await expect(sendContactNotification(SUBMISSION)).resolves.toBeUndefined();

    expect(reportError).toHaveBeenCalledWith(
      expect.objectContaining({ message }),
      { message: "Contact notification email failed", submissionId: SUBMISSION.id },
      { level: "warn" },
    );
  });
});
