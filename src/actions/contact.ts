"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { sendContactNotification } from "@/lib/email/send-contact-notification";
import { reportError } from "@/lib/report-error";
import { site } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";
import type { ContactField, ContactState } from "@/lib/types";
import { contactSchema, fieldErrors } from "@/lib/validation";

const MIN_FILL_MS = 3000;

const SUCCESS: ContactState = {
  status: "success",
  message: "Thanks! Jake will reply within 1 business day.",
};

const FAILURE: ContactState = {
  status: "error",
  message: `Something went wrong sending your message. Please email ${site.email} instead.`,
};

export async function submitContact(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  // Bots fill every field; pretend it worked so they don't retry.
  if (formData.get("website")) return SUCCESS;

  const startedAt = Number(formData.get("startedAt"));
  if (!Number.isFinite(startedAt) || Date.now() - startedAt < MIN_FILL_MS) {
    return {
      status: "error",
      message: "That was quick! Give your message a once-over, then send it again.",
    };
  }

  const parsed = contactSchema.safeParse({
    name: formData.get("name") ?? "",
    email: String(formData.get("email") ?? "").trim(),
    projectType: formData.get("projectType") ?? "",
    budget: formData.get("budget") || null,
    message: formData.get("message") ?? "",
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      errors: fieldErrors<ContactField>(parsed.error),
    };
  }

  const ipHash = await hashClientIp();
  const supabase = createPublicClient();
  if (!ipHash || !supabase) {
    reportError(
      new Error("Contact form is misconfigured: check Supabase env vars and IP_HASH_SALT."),
    );
    return FAILURE;
  }

  const { name, email, projectType, budget, message } = parsed.data;
  const { data: id, error } = await supabase.rpc("submit_contact", {
    p_name: name,
    p_email: email,
    p_project_type: projectType,
    p_budget_range: budget ?? undefined,
    p_message: message,
    p_ip_hash: ipHash,
  });

  if (error?.message.includes("rate_limited")) {
    return {
      status: "error",
      message: "You've sent a few messages already — please try again in a few minutes.",
    };
  }
  if (error) {
    reportError(error, { message: "submit_contact failed" });
    return FAILURE;
  }

  // After the response, so the visitor isn't kept waiting and a mail outage can't
  // turn a saved message into an error.
  const receivedAt = new Date();
  after(() =>
    sendContactNotification({ id, name, email, projectType, budget, message, receivedAt }),
  );

  return SUCCESS;
}

/** Salted hash so rate limiting works without storing raw IP addresses. */
async function hashClientIp(): Promise<string | null> {
  const salt = process.env.IP_HASH_SALT;
  if (!salt) return null;

  const requestHeaders = await headers();
  const ip =
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    requestHeaders.get("x-real-ip") ||
    "unknown";

  return createHash("sha256").update(`${ip}${salt}`).digest("hex");
}
