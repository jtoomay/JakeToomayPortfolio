import { execFileSync } from "node:child_process";
import { E2E_EMAIL_DOMAIN, E2E_PREFIX, FULL } from "./env";

/**
 * Service-role access to local Supabase for full-stack setup and teardown only.
 * Specs never use this: they drive the app through the browser like a real admin.
 */

let cachedKey: string | null = null;

/** From SUPABASE_SERVICE_ROLE_KEY (CI), otherwise `supabase status -o env`. */
function serviceRoleKey(): string {
  if (cachedKey) return cachedKey;
  const fromEnv = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (fromEnv) return (cachedKey = fromEnv);

  const output = execFileSync("pnpm", ["exec", "supabase", "status", "-o", "env"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const match = output.match(/^SERVICE_ROLE_KEY="?([^"\n]+)"?$/m);
  if (!match) {
    throw new Error(
      "Couldn't read SERVICE_ROLE_KEY from `supabase status -o env`. Is local Supabase running?",
    );
  }
  return (cachedKey = match[1]);
}

async function request<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const key = serviceRoleKey();
  const response = await fetch(`${FULL.supabaseUrl}${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`${init.method ?? "GET"} ${path} failed (${response.status}): ${text}`);
  }
  return (text ? JSON.parse(text) : null) as T;
}

/** Fails with a clear next step instead of a connection error deep inside a test. */
export async function assertSupabaseReachable() {
  try {
    await fetch(`${FULL.supabaseUrl}/auth/v1/health`, { signal: AbortSignal.timeout(5_000) });
  } catch {
    throw new Error(
      `Local Supabase isn't reachable at ${FULL.supabaseUrl}. Run \`pnpm db:start\` (Docker must be running).`,
    );
  }
}

type AuthUser = { id: string; email?: string };

async function listUsers(): Promise<AuthUser[]> {
  const { users } = await request<{ users: AuthUser[] }>("/auth/v1/admin/users?page=1&per_page=1000");
  return users;
}

const isE2EEmail = (email?: string) =>
  Boolean(email?.startsWith(E2E_PREFIX) && email.endsWith(`@${E2E_EMAIL_DOMAIN}`));

/** Creates a confirmed user, or resets the password if a previous run left it behind. */
export async function upsertUser(email: string, password: string): Promise<string> {
  const existing = (await listUsers()).find((user) => user.email === email);
  if (existing) {
    await request(`/auth/v1/admin/users/${existing.id}`, {
      method: "PUT",
      body: JSON.stringify({ password }),
    });
    return existing.id;
  }

  const user = await request<AuthUser>("/auth/v1/admin/users", {
    method: "POST",
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  return user.id;
}

export async function grantAdmin(userId: string) {
  await request("/rest/v1/admins?on_conflict=user_id", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify({ user_id: userId }),
  });
}

/** Deletes only e2e-*@example.test users. Their admins rows cascade. */
export async function deleteE2EUsers(): Promise<number> {
  const users = (await listUsers()).filter((user) => isE2EEmail(user.email));
  for (const user of users) {
    await request(`/auth/v1/admin/users/${user.id}`, { method: "DELETE" });
  }
  return users.length;
}

async function deleteRows<Row>(table: string, filter: string): Promise<Row[]> {
  return request<Row[]>(`/rest/v1/${table}?${filter}`, {
    method: "DELETE",
    headers: { Prefer: "return=representation" },
  });
}

/** Removes every row the full-stack specs could have created, plus uploaded images. */
export async function deleteE2EData() {
  const like = encodeURIComponent(`${E2E_PREFIX}*`);

  const projects = await deleteRows<{ image_path: string | null }>("projects", `slug=like.${like}`);
  const images = projects.flatMap((project) => (project.image_path ? [project.image_path] : []));
  if (images.length > 0) {
    await request("/storage/v1/object/project-images", {
      method: "DELETE",
      body: JSON.stringify({ prefixes: images }),
    });
  }

  const testimonials = await deleteRows("testimonials", `name=like.${like}`);
  const submissions = await deleteRows(
    "contact_submissions",
    `or=(name.like.${like},email.like.${encodeURIComponent(`*@${E2E_EMAIL_DOMAIN}`)})`,
  );

  return {
    projects: projects.length,
    images: images.length,
    testimonials: testimonials.length,
    submissions: submissions.length,
  };
}
