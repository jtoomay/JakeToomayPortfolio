// @vitest-environment node
import { formData } from "@test/form-data";
import { getCookie, RedirectError } from "@test/mocks/next";
import { createUser, db } from "@test/msw/db";
import { AUTH_COOKIE, decodeSession, signInAs } from "@test/session";
import { describe, expect, it } from "vitest";
import type { FormState } from "@/lib/types";
import { signIn, signOut, type LoginField } from "./auth";

const IDLE: FormState<LoginField> = { status: "idle" };
const PASSWORD = "correct-horse-battery-staple";

const login = (email: string, password: string) => signIn(IDLE, formData({ email, password }));

describe("signIn", () => {
  it("requires an email and a password", async () => {
    expect(await login(" ", "")).toEqual({
      status: "error",
      errors: { email: "Enter your email address.", password: "Enter your password." },
    });
  });

  it("treats missing fields as empty", async () => {
    const result = await signIn(IDLE, new FormData());
    expect(result.errors).toHaveProperty("password", "Enter your password.");
  });

  it("rejects wrong credentials without saying which part was wrong", async () => {
    createUser({ email: "jake@toomay.dev", admin: true });

    expect(await login("jake@toomay.dev", "wrong")).toEqual({
      status: "error",
      message: "Incorrect email or password.",
    });
    expect(getCookie(AUTH_COOKIE)).toBeUndefined();
  });

  it("signs non-admins straight back out", async () => {
    createUser({ email: "visitor@example.test", admin: false });

    expect(await login("visitor@example.test", PASSWORD)).toEqual({
      status: "error",
      message: "This account doesn't have admin access.",
    });
    expect(getCookie(AUTH_COOKIE)).toBeUndefined();
    expect(db.refreshTokens.size).toBe(0);
  });

  it("stores the session and redirects admins to the dashboard", async () => {
    const admin = createUser({ email: "jake@toomay.dev", admin: true });

    await expect(login(" jake@toomay.dev ", PASSWORD)).rejects.toEqual(new RedirectError("/admin"));
    expect(decodeSession(getCookie(AUTH_COOKIE)!).user.id).toBe(admin.id);
  });
});

describe("signOut", () => {
  it("ends the session and returns to the login page", async () => {
    signInAs({ admin: true });

    await expect(signOut()).rejects.toEqual(new RedirectError("/admin/login"));
    expect(getCookie(AUTH_COOKIE)).toBeUndefined();
    expect(db.refreshTokens.size).toBe(0);
  });
});
