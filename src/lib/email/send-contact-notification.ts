import "server-only";
import { Resend } from "resend";
import { getResendConfig, siteUrl } from "@/lib/env";
import { reportError } from "@/lib/report-error";
import { type ContactNotification, renderContactNotification } from "./contact-notification";

/**
 * Emails Jake about a new contact submission. The submission is already saved by the time
 * this runs, so it never throws: a failed email is logged and the lead stays in the inbox.
 */
export async function sendContactNotification(submission: ContactNotification): Promise<void> {
  const config = getResendConfig();
  if (!config) {
    if (process.env.NODE_ENV === "production") {
      reportError(
        new Error("RESEND_API_KEY is not set, so no email was sent"),
        { message: "Contact notification skipped" },
        { level: "warn" },
      );
    }
    return;
  }

  const { subject, html, text } = renderContactNotification(submission, siteUrl);
  const resend = new Resend(config.apiKey, { baseUrl: config.baseUrl });

  // The SDK returns API and network failures as `error` instead of throwing.
  const { error } = await resend.emails.send({
    from: config.from,
    to: [config.to],
    replyTo: submission.email,
    subject,
    html,
    text,
  });

  if (error) {
    reportError(
      error,
      { message: "Contact notification email failed", submissionId: submission.id },
      { level: "warn" },
    );
  }
}
