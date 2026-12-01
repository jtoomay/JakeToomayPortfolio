// @vitest-environment node
import { getCookie, RedirectError, setCookiesWritable } from "@test/mocks/next";
import { db } from "@test/msw/db";
import { AUTH_COOKIE, decodeSession, signInAs } from "@test/session";
import { describe, expect, it } from "vitest";
import { getAdmin, requireAdmin } from "./auth";

describe("getAdmin", () => {
  it("is null for visitors without a session", async () => {
    expect(await getAdmin()).toBeNull();
  });

  it("is null for signed-in users who aren't admins", async () => {
    signInAs({ admin: false });
    expect(await getAdmin()).toBeNull();
  });

  it("is null when the session's user no longer exists", async () => {
    signInAs({ admin: true });
    db.users = [];
    expect(await getAdmin()).toBeNull();
  });

  it("returns the admin's id and email", async () => {
    const { user } = signInAs({ admin: true, email: "jake@toomay.dev" });
    expect(await getAdmin()).toEqual({ id: user.id, email: "jake@toomay.dev" });
  });

  it("uses an empty email when the token has none", async () => {
    const { user } = signInAs({ admin: true, claims: { email: undefined } });
    expect(await getAdmin()).toEqual({ id: user.id, email: "" });
  });

  it("refreshes an expired session and stores the new tokens", async () => {
    const { user, session } = signInAs({ admin: true, expiresIn: -60 });

    expect(await getAdmin()).toMatchObject({ id: user.id });
    expect(decodeSession(getCookie(AUTH_COOKIE)!).refresh_token).not.toBe(session.refresh_token);
  });

  it("still works in Server Components, where refreshed cookies can't be written", async () => {
    const { user } = signInAs({ admin: true, expiresIn: -60 });
    setCookiesWritable(false);

    expect(await getAdmin()).toMatchObject({ id: user.id });
  });
});

describe("requireAdmin", () => {
  it("returns the admin", async () => {
    const { user } = signInAs({ admin: true });
    expect(await requireAdmin()).toMatchObject({ id: user.id });
  });

  it.each([
    ["visitors", () => {}],
    ["non-admins", () => signInAs({ admin: false })],
  ])("redirects %s to the login page", async (_label, arrange) => {
    arrange();
    await expect(requireAdmin()).rejects.toEqual(new RedirectError("/admin/login"));
  });
});
