"use server";

import { randomUUID } from "node:crypto";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { reportError } from "@/lib/report-error";
import { PROJECT_IMAGES_BUCKET } from "@/lib/supabase/public";
import { moveRow, nextSortOrder, type Direction } from "@/lib/supabase/reorder";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";
import {
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  fieldErrors,
  idSchema,
  projectSchema,
  slugify,
} from "@/lib/validation";

export type ProjectField =
  | "title"
  | "slug"
  | "summary"
  | "description"
  | "tags"
  | "liveUrl"
  | "image";

type ProjectFormState = FormState<ProjectField>;
type Supabase = Awaited<ReturnType<typeof createClient>>;

const EXTENSIONS: Record<(typeof IMAGE_TYPES)[number], string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/avif": "avif",
};

/** Creates a project when no id is posted, otherwise updates it. */
export async function saveProject(
  _prev: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  await requireAdmin();

  const id = formData.get("id")?.toString() || null;
  if (id && !idSchema.safeParse(id).success) {
    return { status: "error", message: "Invalid project id." };
  }

  const parsed = projectSchema.safeParse({
    title: formData.get("title") ?? "",
    slug: formData.get("slug") ?? "",
    summary: formData.get("summary") ?? "",
    description: formData.get("description") ?? "",
    tags: formData.get("tags") ?? "",
    liveUrl: formData.get("liveUrl") ?? "",
    featured: formData.get("featured") === "on",
    published: formData.get("published") === "on",
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      errors: fieldErrors<ProjectField>(parsed.error),
    };
  }

  const upload = formData.get("image");
  const file = upload instanceof File && upload.size > 0 ? upload : null;
  const imageProblem = file && validateImage(file);
  if (imageProblem) {
    return { status: "error", message: imageProblem, errors: { image: imageProblem } };
  }

  const { slug, liveUrl, ...fields } = parsed.data;
  const finalSlug = slug || slugify(fields.title);
  if (!finalSlug) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      errors: { slug: "Add a slug: the title has no letters or numbers to build one from." },
    };
  }

  const supabase = await createClient();

  let previousImage: string | null = null;
  if (id) {
    const { data: existing } = await supabase
      .from("projects")
      .select("image_path")
      .eq("id", id)
      .maybeSingle();
    if (!existing) return { status: "error", message: "That project no longer exists." };
    previousImage = existing.image_path;
  }

  let imagePath = formData.get("removeImage") === "on" ? null : previousImage;
  if (file) {
    const uploaded = await uploadImage(supabase, file);
    if (!uploaded) return { status: "error", message: "Image upload failed. Please try again." };
    imagePath = uploaded;
  }

  const row = { ...fields, slug: finalSlug, live_url: liveUrl, image_path: imagePath };
  const { error } = id
    ? await supabase.from("projects").update(row).eq("id", id)
    : await supabase
        .from("projects")
        .insert({ ...row, sort_order: await nextSortOrder(supabase, "projects") });

  if (error) {
    if (file && imagePath) await removeImage(supabase, imagePath);
    if (error.code === "23505") {
      return {
        status: "error",
        message: "Please fix the highlighted fields.",
        errors: { slug: "Another project already uses this slug." },
      };
    }
    reportError(error, { message: "Failed to save project" });
    return { status: "error", message: "Couldn't save the project. Please try again." };
  }

  if (previousImage && previousImage !== imagePath) await removeImage(supabase, previousImage);

  updateTag("projects");
  redirect("/admin/projects");
}

export async function deleteProject(id: string) {
  await requireAdmin();
  assertId(id);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .delete()
    .eq("id", id)
    .select("image_path")
    .maybeSingle();
  if (error) throw new Error(`Failed to delete project: ${error.message}`);
  if (data?.image_path) await removeImage(supabase, data.image_path);

  updateTag("projects");
  redirect("/admin/projects");
}

export async function moveProject(id: string, direction: Direction) {
  await requireAdmin();
  assertId(id);

  await moveRow(await createClient(), "projects", id, direction);
  updateTag("projects");
}

export async function setProjectPublished(id: string, published: boolean) {
  await updateProjectFlag(id, { published });
}

export async function setProjectFeatured(id: string, featured: boolean) {
  await updateProjectFlag(id, { featured });
}

async function updateProjectFlag(
  id: string,
  flag: { published: boolean } | { featured: boolean },
) {
  await requireAdmin();
  assertId(id);

  const supabase = await createClient();
  const { error } = await supabase.from("projects").update(flag).eq("id", id);
  if (error) throw new Error(`Failed to update project: ${error.message}`);
  updateTag("projects");
}

function assertId(id: string) {
  if (!idSchema.safeParse(id).success) throw new Error("Invalid project id.");
}

function validateImage(file: File): string | null {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return "Use a PNG, JPEG, WebP or AVIF image.";
  }
  if (file.size > MAX_IMAGE_BYTES) return "Images must be 5 MB or smaller.";
  return null;
}

async function uploadImage(supabase: Supabase, file: File): Promise<string | null> {
  const extension = EXTENSIONS[file.type as keyof typeof EXTENSIONS];
  // Unique names let the CDN cache each file forever; replacing an image means a new URL.
  const path = `projects/${randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(PROJECT_IMAGES_BUCKET)
    .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) {
    reportError(error, { message: "Image upload failed" });
    return null;
  }
  return path;
}

async function removeImage(supabase: Supabase, path: string) {
  const { error } = await supabase.storage.from(PROJECT_IMAGES_BUCKET).remove([path]);
  // An orphaned file is harmless, so log instead of failing the save.
  if (error) reportError(error, { message: "Failed to remove image", path });
}
