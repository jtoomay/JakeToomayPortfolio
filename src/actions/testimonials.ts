"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { reportError } from "@/lib/report-error";
import { moveRow, nextSortOrder, type Direction } from "@/lib/supabase/reorder";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";
import { fieldErrors, idSchema, testimonialSchema } from "@/lib/validation";

export type TestimonialField = "name" | "role" | "quote";

type TestimonialFormState = FormState<TestimonialField>;

/** Creates a testimonial when no id is posted, otherwise updates it. */
export async function saveTestimonial(
  _prev: TestimonialFormState,
  formData: FormData,
): Promise<TestimonialFormState> {
  await requireAdmin();

  const id = formData.get("id")?.toString() || null;
  if (id && !idSchema.safeParse(id).success) {
    return { status: "error", message: "Invalid testimonial id." };
  }

  const parsed = testimonialSchema.safeParse({
    name: formData.get("name") ?? "",
    role: formData.get("role") ?? "",
    quote: formData.get("quote") ?? "",
    published: formData.get("published") === "on",
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      errors: fieldErrors<TestimonialField>(parsed.error),
    };
  }

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("testimonials").update(parsed.data).eq("id", id)
    : await supabase
        .from("testimonials")
        .insert({ ...parsed.data, sort_order: await nextSortOrder(supabase, "testimonials") });

  if (error) {
    reportError(error, { message: "Failed to save testimonial" });
    return { status: "error", message: "Couldn't save the testimonial. Please try again." };
  }

  updateTag("testimonials");
  return { status: "success", message: id ? "Testimonial updated." : "Testimonial added." };
}

export async function deleteTestimonial(id: string) {
  await requireAdmin();
  assertId(id);

  const supabase = await createClient();
  const { error } = await supabase.from("testimonials").delete().eq("id", id);
  if (error) throw new Error(`Failed to delete testimonial: ${error.message}`);
  updateTag("testimonials");
}

export async function moveTestimonial(id: string, direction: Direction) {
  await requireAdmin();
  assertId(id);

  await moveRow(await createClient(), "testimonials", id, direction);
  updateTag("testimonials");
}

export async function setTestimonialPublished(id: string, published: boolean) {
  await requireAdmin();
  assertId(id);

  const supabase = await createClient();
  const { error } = await supabase.from("testimonials").update({ published }).eq("id", id);
  if (error) throw new Error(`Failed to update testimonial: ${error.message}`);
  updateTag("testimonials");
}

function assertId(id: string) {
  if (!idSchema.safeParse(id).success) throw new Error("Invalid testimonial id.");
}
