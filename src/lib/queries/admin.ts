import "server-only";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { AdminProject, AdminTestimonial, Submission, SubmissionStatus } from "@/lib/types";
import { toAdminProject, toAdminTestimonial, toSubmission } from "./mappers";

// Uncached reads for the admin dashboard. Each one checks admin access itself,
// so a page can't accidentally render data before the auth gate.

export type InboxFilter = "inbox" | SubmissionStatus;

async function adminClient() {
  await requireAdmin();
  return createClient();
}

export async function countNewSubmissions(): Promise<number> {
  const supabase = await adminClient();
  const { count, error } = await supabase
    .from("contact_submissions")
    .select("id", { count: "exact", head: true })
    .eq("status", "new");
  if (error) throw new Error(`Failed to count submissions: ${error.message}`);
  return count ?? 0;
}

export async function listSubmissions(filter: InboxFilter): Promise<Submission[]> {
  const supabase = await adminClient();
  let query = supabase
    .from("contact_submissions")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  query = filter === "inbox" ? query.neq("status", "archived") : query.eq("status", filter);

  const { data, error } = await query;
  if (error) throw new Error(`Failed to load submissions: ${error.message}`);
  return data.map(toSubmission);
}

export async function getSubmission(id: string): Promise<Submission | null> {
  const supabase = await adminClient();
  const { data, error } = await supabase
    .from("contact_submissions")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Failed to load submission: ${error.message}`);
  return data ? toSubmission(data) : null;
}

export async function listProjects(): Promise<AdminProject[]> {
  const supabase = await adminClient();
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error(`Failed to load projects: ${error.message}`);
  return data.map(toAdminProject);
}

export async function getProject(id: string): Promise<AdminProject | null> {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("projects").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Failed to load project: ${error.message}`);
  return data ? toAdminProject(data) : null;
}

export async function listTestimonials(): Promise<AdminTestimonial[]> {
  const supabase = await adminClient();
  const { data, error } = await supabase
    .from("testimonials")
    .select("*")
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error(`Failed to load testimonials: ${error.message}`);
  return data.map(toAdminTestimonial);
}
