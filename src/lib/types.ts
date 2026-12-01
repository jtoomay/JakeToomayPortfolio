/**
 * Shared shapes passed from the data layer (lib/queries) to UI components.
 * UI never touches raw database rows — only these types.
 */

export type Project = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  tags: string[];
  imageUrl: string | null;
  liveUrl: string | null;
  featured: boolean;
};

export type Testimonial = {
  id: string;
  name: string;
  role: string | null;
  quote: string;
};

export type ContactField = "name" | "email" | "projectType" | "budget" | "message";

export type ContactState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Partial<Record<ContactField, string>>;
};

/* Admin-only shapes */

/** Generic result for admin forms driven by useActionState. */
export type FormState<Field extends string = string> = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Partial<Record<Field, string>>;
};

export type AdminProject = Project & {
  published: boolean;
};

export type AdminTestimonial = Testimonial & {
  published: boolean;
};

export type SubmissionStatus = "new" | "read" | "archived";

export type Submission = {
  id: string;
  name: string;
  email: string;
  company: string | null;
  projectType: string;
  budgetRange: string | null;
  message: string;
  status: SubmissionStatus;
  createdAt: string;
};
