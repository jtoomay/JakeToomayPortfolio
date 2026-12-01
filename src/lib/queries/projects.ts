import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { reportError } from "@/lib/report-error";
import { createPublicClient } from "@/lib/supabase/public";
import type { Project } from "@/lib/types";
import { toProject } from "./mappers";

// Public reads for the marketing site. Cached until an admin edit calls
// updateTag("projects"). Failures are logged and degrade to empty results so a
// missing or unreachable database never breaks the build or the homepage.

async function readPublishedProjects(): Promise<Project[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("published", true)
    .order("sort_order")
    .order("created_at");

  if (error) {
    reportError(error, { message: "Failed to load projects" });
    return [];
  }
  return data.map(toProject);
}

export async function getPublishedProjects(): Promise<Project[]> {
  "use cache";
  cacheTag("projects");
  cacheLife("hours");
  return readPublishedProjects();
}

export async function getFeaturedProjects(): Promise<Project[]> {
  "use cache";
  cacheTag("projects");
  cacheLife("hours");
  const projects = await readPublishedProjects();
  return projects.filter((project) => project.featured);
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  "use cache";
  cacheTag("projects");
  cacheLife("hours");

  const supabase = createPublicClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("published", true)
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    reportError(error, { message: "Failed to load project", slug });
    return null;
  }
  return data ? toProject(data) : null;
}
