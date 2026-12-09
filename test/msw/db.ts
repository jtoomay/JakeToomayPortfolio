/**
 * In-memory fake of the Supabase database and storage used by the MSW handlers.
 * Column names follow supabase/migrations; the default seed mirrors supabase/seed.sql.
 *
 * Loaded by plain Node too (see http-server.ts): erasable TypeScript and relative
 * `.ts` imports only.
 */
import {
  SEED_PROJECT,
  type AdminRow,
  type ProjectRow,
  type SubmissionRow,
  type TestimonialRow,
} from "../fixtures.ts";

export type UserRecord = { id: string; email: string; password: string };

export type StoredObject = {
  bucket: string;
  path: string;
  contentType: string;
  size: number;
  createdAt: string;
};

/** An email accepted by the fake Resend API, with the request body as sent (snake_case). */
export type SentEmail = {
  id: string;
  from: string;
  to: string | string[];
  reply_to?: string | string[];
  subject: string;
  html?: string;
  text?: string;
  created_at: string;
};

export type Db = {
  projects: ProjectRow[];
  testimonials: TestimonialRow[];
  contact_submissions: SubmissionRow[];
  admins: AdminRow[];
  /** auth.users, with plain-text passwords (it's a fake). */
  users: UserRecord[];
  /** refresh token -> user id */
  refreshTokens: Map<string, string>;
  /** `${bucket}/${path}` -> object metadata */
  storage: Map<string, StoredObject>;
  /** Outbox of the fake Resend API (not part of Supabase). */
  emails: SentEmail[];
};

export type TableName = "projects" | "testimonials" | "contact_submissions" | "admins";

export const db: Db = {
  projects: [],
  testimonials: [],
  contact_submissions: [],
  admins: [],
  users: [],
  refreshTokens: new Map(),
  storage: new Map(),
  emails: [],
};

/** Restores the seed state. `empty: true` leaves every table empty. */
export function resetDb(options: { empty?: boolean } = {}) {
  db.projects = options.empty ? [] : [structuredClone(SEED_PROJECT)];
  db.testimonials = [];
  db.contact_submissions = [];
  db.admins = [];
  db.users = [];
  db.refreshTokens = new Map();
  db.storage = new Map();
  db.emails = [];
}

resetDb();

/** Creates an auth user, optionally granting admin like the seed's `insert into admins`. */
export function createUser({
  email = `user-${db.users.length + 1}@example.test`,
  password = "correct-horse-battery-staple",
  admin = false,
}: { email?: string; password?: string; admin?: boolean } = {}): UserRecord {
  const user = { id: crypto.randomUUID(), email, password };
  db.users.push(user);
  if (admin) db.admins.push({ user_id: user.id, created_at: new Date().toISOString() });
  return user;
}

export function isAdminUser(userId: string | undefined) {
  return Boolean(userId && db.admins.some((admin) => admin.user_id === userId));
}

export function storageKey(bucket: string, path: string) {
  return `${bucket}/${path}`;
}

/** JSON-safe copy of the whole database (passwords and tokens left out). */
export function snapshotDb() {
  return {
    projects: db.projects,
    testimonials: db.testimonials,
    contact_submissions: db.contact_submissions,
    admins: db.admins,
    users: db.users.map(({ id, email }) => ({ id, email })),
    storage: [...db.storage.values()],
    emails: db.emails,
  };
}
