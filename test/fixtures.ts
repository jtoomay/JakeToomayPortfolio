/**
 * Row fixtures shared by the MSW fake database, unit tests and the e2e mock server.
 *
 * This file is loaded by plain Node (`pnpm mock:supabase`) as well as Vitest, so it
 * only uses erasable TypeScript and relative imports with explicit `.ts` extensions.
 */
import type { Tables } from "../src/lib/supabase/database.types.ts";

export type ProjectRow = Tables<"projects">;
export type TestimonialRow = Tables<"testimonials">;
export type SubmissionRow = Tables<"contact_submissions">;
export type AdminRow = Tables<"admins">;

const SEED_TIMESTAMP = "2026-12-01T00:00:00.000Z";

/** Mirrors the single project inserted by supabase/seed.sql. */
export const SEED_PROJECT: ProjectRow = {
  id: "00000000-0000-4000-8000-000000000001",
  slug: "sample-local-bakery-ordering-app",
  title: "Sample: Local Bakery Ordering App",
  summary:
    "Placeholder project so the Work section has something to show. Replace or unpublish it from /admin/projects.",
  description:
    "This is sample content seeded for local development. A real case study would describe the client, the problem, what was built and the results.",
  tags: ["Sample", "Mobile ordering", "Web app"],
  image_path: null,
  live_url: null,
  featured: true,
  published: true,
  sort_order: 0,
  created_at: SEED_TIMESTAMP,
  updated_at: SEED_TIMESTAMP,
};

let sequence = 0;
const nextSequence = () => ++sequence;
const now = () => new Date().toISOString();

export function buildProject(overrides: Partial<ProjectRow> = {}): ProjectRow {
  const n = nextSequence();
  const timestamp = now();
  return {
    id: crypto.randomUUID(),
    slug: `project-${n}`,
    title: `Project ${n}`,
    summary: `Summary ${n}`,
    description: `Description ${n}`,
    tags: [],
    image_path: null,
    live_url: null,
    featured: false,
    published: true,
    sort_order: 0,
    created_at: timestamp,
    updated_at: timestamp,
    ...overrides,
  };
}

export function buildTestimonial(overrides: Partial<TestimonialRow> = {}): TestimonialRow {
  const n = nextSequence();
  const timestamp = now();
  return {
    id: crypto.randomUUID(),
    name: `Client ${n}`,
    role: `Owner, Shop ${n}`,
    quote: `Quote ${n}`,
    published: true,
    sort_order: 0,
    created_at: timestamp,
    updated_at: timestamp,
    ...overrides,
  };
}

export function buildSubmission(overrides: Partial<SubmissionRow> = {}): SubmissionRow {
  const n = nextSequence();
  return {
    id: crypto.randomUUID(),
    name: `Visitor ${n}`,
    email: `visitor${n}@example.test`,
    company: null,
    project_type: "website",
    budget_range: null,
    message: `I would like a website for my business (${n}).`,
    status: "new",
    ip_hash: null,
    created_at: now(),
    ...overrides,
  };
}
