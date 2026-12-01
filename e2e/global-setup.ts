import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { expect, test as setup } from "@playwright/test";
import { ADMIN_STORAGE_STATE, CREDS_FILE, E2E_USERS, type Creds } from "./support/env";
import { LoginPage } from "./support/pages/admin";
import { assertSupabaseReachable, deleteE2EData, grantAdmin, upsertUser } from "./support/supabase-admin";

// Runs once before the full-stack projects (the "full-setup" project in playwright.config.ts).

setup("create e2e users and sign in as admin", async ({ page }) => {
  await assertSupabaseReachable();

  // Leftovers from an interrupted run would otherwise show up in lists and slugs.
  await deleteE2EData();

  const creds = {} as Creds;
  for (const [role, email] of Object.entries(E2E_USERS) as [keyof Creds, string][]) {
    const password = randomBytes(18).toString("base64url");
    const userId = await upsertUser(email, password);
    if (role !== "nonAdmin") await grantAdmin(userId);
    creds[role] = { email, password };
  }

  await mkdir(path.dirname(CREDS_FILE), { recursive: true });
  await writeFile(CREDS_FILE, JSON.stringify(creds, null, 2), { mode: 0o600 });

  const login = new LoginPage(page);
  await login.goto();
  await login.signIn(creds.admin.email, creds.admin.password);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Inbox", level: 1 })).toBeVisible();

  await page.context().storageState({ path: ADMIN_STORAGE_STATE });
});
