import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { reportError } from "@/lib/report-error";
import { createPublicClient } from "@/lib/supabase/public";
import type { Project } from "@/lib/types";
import { toProject } from "./mappers";

// Public reads for the marketing site. Cached for hours, and until an admin edit calls
// updateTag("projects"). A failed read degrades to an empty result so an unreachable
// database never breaks the build or the homepage, but it's only cached for minutes
// (see cacheLife "minutes": revalidates after 1 minute) so the site recovers on its own
// instead of looking empty for hours.

type ProjectsResult = { projects: Project[]; failed: boolean };

async function readPublishedProjects(): Promise<ProjectsResult> {
  const supabase = createPublicClient();
  if (!supabase) return { projects: [], failed: false };

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("published", true)
    .order("sort_order")
    .order("created_at");

  if (error) {
    reportError(error, { message: "Failed to load projects" }, { level: "warn" });
    return { projects: [], failed: true };
  }
  return { projects: data.map(toProject), failed: false };
}

export async function getPublishedProjects(): Promise<Project[]> {
  "use cache";
  cacheTag("projects");
  const { projects, failed } = await readPublishedProjects();
  if (failed) cacheLife("minutes");
  else cacheLife("hours");
  return projects;
}

export async function getFeaturedProjects(): Promise<Project[]> {
  "use cache";
  cacheTag("projects");
  const { projects, failed } = await readPublishedProjects();
  if (failed) cacheLife("minutes");
  else cacheLife("hours");
  return projects.filter((project) => project.featured);
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  "use cache";
  cacheTag("projects");

  const supabase = createPublicClient();
  if (!supabase) {
    cacheLife("hours");
    return null;
  }

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("published", true)
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    reportError(error, { message: "Failed to load project", slug }, { level: "warn" });
    cacheLife("minutes");
    return null;
  }
  cacheLife("hours");
  return data ? toProject(data) : null;
}
