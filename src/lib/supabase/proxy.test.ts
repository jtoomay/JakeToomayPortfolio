// @vitest-environment node
import { issueSession } from "@test/msw/auth";
import { createUser, db } from "@test/msw/db";
import { AUTH_COOKIE, decodeSession, encodeSession } from "@test/session";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { updateSession } from "./proxy";

function requestWithSession({ expiresIn }: { expiresIn?: number } = {}) {
  const user = createUser({ admin: true });
  const session = issueSession(user, { expiresIn });
  const request = new NextRequest("http://localhost:3000/admin", {
    headers: { cookie: `${AUTH_COOKIE}=${encodeSession(session)}` },
  });
  return { request, session };
}

describe("updateSession", () => {
  it("reports no session for anonymous visitors", async () => {
    const { response, hasSession } = await updateSession(new NextRequest("http://localhost:3000/admin"));

    expect(hasSession).toBe(false);
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("reports a session when the cookie holds a valid token", async () => {
    const { request } = requestWithSession();
    const { response, hasSession } = await updateSession(request);

    expect(hasSession).toBe(true);
    expect(response.cookies.get(AUTH_COOKIE)).toBeUndefined();
  });

  it("reports no session when the token is rejected", async () => {
    const { request } = requestWithSession();
    db.users = [];

    expect((await updateSession(request)).hasSession).toBe(false);
  });

  it("refreshes an expired session onto both the request and the response", async () => {
    const { request, session } = requestWithSession({ expiresIn: -60 });

    const { response, hasSession } = await updateSession(request);

    expect(hasSession).toBe(true);
    const refreshed = response.cookies.get(AUTH_COOKIE)?.value;
    expect(refreshed).toBeDefined();
    expect(decodeSession(refreshed!).refresh_token).not.toBe(session.refresh_token);
    expect(request.cookies.get(AUTH_COOKIE)?.value).toBe(refreshed);
    // @supabase/ssr marks auth responses as uncacheable.
    expect(response.headers.get("cache-control")).toMatch(/no-store/);
  });

  it("skips Supabase entirely when it isn't configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    const { request } = requestWithSession();

    expect((await updateSession(request)).hasSession).toBe(false);
  });
});
