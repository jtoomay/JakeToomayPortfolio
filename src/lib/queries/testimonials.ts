import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { reportError } from "@/lib/report-error";
import { createPublicClient } from "@/lib/supabase/public";
import type { Testimonial } from "@/lib/types";
import { toTestimonial } from "./mappers";

// Cached for hours, and until an admin edit calls updateTag("testimonials"). A failed
// read degrades to an empty list so the homepage still renders, and is only cached for
// minutes so the section comes back on its own once the database is reachable.
export async function getPublishedTestimonials(): Promise<Testimonial[]> {
  "use cache";
  cacheTag("testimonials");

  const supabase = createPublicClient();
  if (!supabase) {
    cacheLife("hours");
    return [];
  }

  const { data, error } = await supabase
    .from("testimonials")
    .select("*")
    .eq("published", true)
    .order("sort_order")
    .order("created_at");

  if (error) {
    reportError(error, { message: "Failed to load testimonials" }, { level: "warn" });
    cacheLife("minutes");
    return [];
  }
  cacheLife("hours");
  return data.map(toTestimonial);
}
