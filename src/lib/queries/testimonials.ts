import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { reportError } from "@/lib/report-error";
import { createPublicClient } from "@/lib/supabase/public";
import type { Testimonial } from "@/lib/types";
import { toTestimonial } from "./mappers";

// Cached until an admin edit calls updateTag("testimonials"). Degrades to an
// empty list on failure so the homepage still renders.
export async function getPublishedTestimonials(): Promise<Testimonial[]> {
  "use cache";
  cacheTag("testimonials");
  cacheLife("hours");

  const supabase = createPublicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("testimonials")
    .select("*")
    .eq("published", true)
    .order("sort_order")
    .order("created_at");

  if (error) {
    reportError(error, { message: "Failed to load testimonials" });
    return [];
  }
  return data.map(toTestimonial);
}
