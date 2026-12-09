import { z } from "zod";
import { BUDGET_RANGES, PROJECT_TYPES } from "@/lib/contact-options";

const requiredText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, { error: `${label} is required.` })
    .max(max, { error: `${label} must be ${max} characters or fewer.` });

const optionalText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `${label} must be ${max} characters or fewer.` })
    .transform((value) => value || null);

export const idSchema = z.uuid();

export const contactSchema = z.object({
  name: requiredText("Name", 100),
  email: z.email({ error: "Please enter a valid email address." }).max(254),
  projectType: z.enum(
    PROJECT_TYPES.map((option) => option.value),
    { error: "Please choose a project type." },
  ),
  budget: z
    .enum(
      BUDGET_RANGES.map((option) => option.value),
      { error: "Please choose a budget range." },
    )
    .nullable(),
  message: z
    .string()
    .trim()
    .min(10, { error: "Tell me a little more (at least 10 characters)." })
    .max(5000, { error: "Please keep your message under 5,000 characters." }),
});

export const loginSchema = z.object({
  email: z.email({ error: "Enter your email address." }),
  password: z.string().min(1, { error: "Enter your password." }),
});

export const slugSchema = z
  .string()
  .max(80, { error: "Slug must be 80 characters or fewer." })
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    error: "Use lowercase letters, numbers and single hyphens only.",
  });

export const projectSchema = z.object({
  title: requiredText("Title", 120),
  slug: z
    .string()
    .trim()
    .pipe(z.union([z.literal(""), slugSchema])),
  summary: optionalText("Summary", 300).transform((value) => value ?? ""),
  description: optionalText("Description", 10000).transform((value) => value ?? ""),
  tags: z
    .string()
    .transform((value) => [
      ...new Set(
        value
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      ),
    ])
    .pipe(z.array(z.string().max(40)).max(12, { error: "Use 12 tags or fewer." })),
  liveUrl: z
    .string()
    .trim()
    .pipe(
      z.union([
        z.literal(""),
        z.url({ protocol: /^https?$/, error: "Enter a full URL starting with https://" }),
      ]),
    )
    .transform((value) => value || null),
  featured: z.boolean(),
  published: z.boolean(),
});

export const testimonialSchema = z.object({
  name: requiredText("Name", 100),
  role: optionalText("Role", 120),
  quote: requiredText("Quote", 1000),
  published: z.boolean(),
});

export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/avif"] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function slugify(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

/** First error message per field, in the shape FormState expects. */
export function fieldErrors<Field extends string>(error: z.ZodError) {
  const errors: Partial<Record<Field, string>> = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as Field;
    errors[field] ??= issue.message;
  }
  return errors;
}
