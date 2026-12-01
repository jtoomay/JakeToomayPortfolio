import "server-only";
import type { Tables } from "@/lib/supabase/database.types";
import { projectImageUrl } from "@/lib/supabase/public";
import type {
  AdminProject,
  AdminTestimonial,
  Project,
  Submission,
  Testimonial,
} from "@/lib/types";

// Database rows never leave the data layer; UI only receives these shapes.

export function toProject(row: Tables<"projects">): Project {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    description: row.description,
    tags: row.tags,
    imageUrl: projectImageUrl(row.image_path),
    liveUrl: row.live_url,
    featured: row.featured,
  };
}

export function toAdminProject(row: Tables<"projects">): AdminProject {
  return { ...toProject(row), published: row.published };
}

export function toTestimonial(row: Tables<"testimonials">): Testimonial {
  return { id: row.id, name: row.name, role: row.role, quote: row.quote };
}

export function toAdminTestimonial(row: Tables<"testimonials">): AdminTestimonial {
  return { ...toTestimonial(row), published: row.published };
}

export function toSubmission(row: Tables<"contact_submissions">): Submission {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    company: row.company,
    projectType: row.project_type,
    budgetRange: row.budget_range,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
  };
}
