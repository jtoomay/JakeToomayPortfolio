import { credsFor } from "../support/creds";
import { expect, test } from "../support/fixtures";
import { LoginPage, signOutButton } from "../support/pages/admin";

// These tests manage their own sessions instead of reusing the saved admin one.
test.use({ storageState: { cookies: [], origins: [] } });

test("signed-out visitors are sent to the login page", async ({ page }) => {
  for (const path of ["/admin", "/admin/projects", "/admin/testimonials"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("an account without admin access is rejected and signed out", async ({ page }) => {
  const { email, password } = credsFor("nonAdmin");
  const login = new LoginPage(page);

  await login.goto();
  await login.signIn(email, password);

  await expect(login.alert).toHaveText("This account doesn't have admin access.");
  await expect(page).toHaveURL(/\/admin\/login$/);

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("wrong password shows a generic error", async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.signIn(credsFor("admin").email, "not-the-password");
  await expect(login.alert).toHaveText("Incorrect email or password.");
});

test("an admin can sign out", async ({ page }) => {
  // A dedicated user: Supabase sign-out revokes every session of the account,
  // which would also end the shared admin session the other specs use.
  const { email, password } = credsFor("signOut");
  const login = new LoginPage(page);

  await login.goto();
  await login.signIn(email, password);
  await expect(page).toHaveURL(/\/admin$/);

  await signOutButton(page).click();
  await expect(page).toHaveURL(/\/admin\/login$/);

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});
