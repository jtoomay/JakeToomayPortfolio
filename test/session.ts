/**
 * Signs a fake user in for server-side tests by writing the Supabase auth cookie
 * that @supabase/ssr reads (`sb-<project-ref>-auth-token`, base64url encoded).
 */
import { setCookie } from "./mocks/next";
import { issueSession, type Session } from "./msw/auth";
import { createUser } from "./msw/db";

/** Project ref is the first label of the Supabase hostname (`supabase.test`). */
export const AUTH_COOKIE = "sb-supabase-auth-token";

export function encodeSession(session: Session) {
  return `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`;
}

export function decodeSession(cookieValue: string): Session {
  return JSON.parse(Buffer.from(cookieValue.replace(/^base64-/, ""), "base64url").toString("utf8"));
}

export function signInAs({
  admin = true,
  email,
  expiresIn,
  claims,
}: {
  admin?: boolean;
  email?: string;
  expiresIn?: number;
  claims?: Record<string, unknown>;
} = {}) {
  const user = createUser({ admin, email });
  const session = issueSession(user, { expiresIn, claims });
  setCookie(AUTH_COOKIE, encodeSession(session));
  return { user, session };
}
