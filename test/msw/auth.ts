/**
 * Fake GoTrue sessions. Access tokens are unsigned HS256 JWTs: supabase-js treats
 * symmetric tokens as opaque and verifies them through `GET /auth/v1/user`, which
 * our handler answers, so no real signing is needed.
 */
import { db, isAdminUser, type UserRecord } from "./db.ts";

export type Role = "anon" | "authenticated" | "admin";

export type Session = {
  access_token: string;
  token_type: "bearer";
  expires_in: number;
  expires_at: number;
  refresh_token: string;
  user: ReturnType<typeof publicUser>;
};

const base64url = (value: string) => Buffer.from(value).toString("base64url");
const nowSeconds = () => Math.floor(Date.now() / 1000);

export function publicUser(user: UserRecord) {
  return {
    id: user.id,
    aud: "authenticated",
    role: "authenticated",
    email: user.email,
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: {},
    created_at: "2026-12-01T00:00:00.000Z",
  };
}

export function issueSession(
  user: UserRecord,
  {
    expiresIn = 3600,
    claims = {},
  }: { expiresIn?: number; claims?: Record<string, unknown> } = {},
): Session {
  const issuedAt = nowSeconds();
  const expiresAt = issuedAt + expiresIn;
  const payload = {
    sub: user.id,
    email: user.email,
    role: "authenticated",
    aud: "authenticated",
    iat: issuedAt,
    exp: expiresAt,
    session_id: crypto.randomUUID(),
    ...claims,
  };
  const accessToken = [
    base64url(JSON.stringify({ alg: "HS256", typ: "JWT" })),
    base64url(JSON.stringify(payload)),
    base64url("mock-signature"),
  ].join(".");

  const refreshToken = crypto.randomUUID();
  db.refreshTokens.set(refreshToken, user.id);

  return {
    access_token: accessToken,
    token_type: "bearer",
    expires_in: expiresIn,
    expires_at: expiresAt,
    refresh_token: refreshToken,
    user: publicUser(user),
  };
}

/** The user behind the request's bearer token, or null for the anon key / bad tokens. */
export function userFromRequest(request: Request): UserRecord | null {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const payload = token?.split(".")[1];
  if (!payload) return null;

  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof claims.exp !== "number" || claims.exp < nowSeconds()) return null;
    return db.users.find((user) => user.id === claims.sub) ?? null;
  } catch {
    return null;
  }
}

/** Mirrors Postgres roles + public.is_admin(). */
export function roleFor(request: Request): { role: Role; user: UserRecord | null } {
  const user = userFromRequest(request);
  if (!user) return { role: "anon", user: null };
  return { role: isAdminUser(user.id) ? "admin" : "authenticated", user };
}
