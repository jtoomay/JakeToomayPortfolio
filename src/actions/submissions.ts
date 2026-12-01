"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { SubmissionStatus } from "@/lib/types";
import { idSchema } from "@/lib/validation";

// Submissions aren't cached, so actions refresh() the route instead of updating
// a cache tag. That also re-renders the inbox "new" badge.

export async function archiveSubmission(id: string) {
  await updateStatus(id, "archived");
  refresh();
}

export async function restoreSubmission(id: string) {
  await updateStatus(id, "read");
  refresh();
}

/** Back to the inbox, since reopening the message would mark it read again. */
export async function markSubmissionUnread(id: string) {
  await updateStatus(id, "new");
  redirect("/admin");
}

/** Called when a submission is opened. Only touches rows that are still new. */
export async function markSubmissionRead(id: string) {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return;

  const supabase = await createClient();
  const { data } = await supabase
    .from("contact_submissions")
    .update({ status: "read" })
    .eq("id", id)
    .eq("status", "new")
    .select("id");

  if (data?.length) refresh();
}

export async function deleteSubmission(id: string) {
  await requireAdmin();
  assertId(id);

  const supabase = await createClient();
  const { error } = await supabase.from("contact_submissions").delete().eq("id", id);
  if (error) throw new Error(`Failed to delete submission: ${error.message}`);

  redirect("/admin");
}

async function updateStatus(id: string, status: SubmissionStatus) {
  await requireAdmin();
  assertId(id);

  const supabase = await createClient();
  const { error } = await supabase.from("contact_submissions").update({ status }).eq("id", id);
  if (error) throw new Error(`Failed to update submission: ${error.message}`);
}

function assertId(id: string) {
  if (!idSchema.safeParse(id).success) throw new Error("Invalid submission id.");
}
