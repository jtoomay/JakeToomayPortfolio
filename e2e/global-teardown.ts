import { rm } from "node:fs/promises";
import { test as teardown } from "@playwright/test";
import { ADMIN_STORAGE_STATE, CREDS_FILE } from "./support/env";
import { deleteE2EData, deleteE2EUsers } from "./support/supabase-admin";

// Runs after the full-stack projects finish, pass or fail (the "full-teardown" project).
// Deletes only e2e-tagged rows and e2e-*@example.test users; the rest of the local data is untouched.

teardown("delete e2e users and data", async () => {
  const removed = await deleteE2EData();
  const users = await deleteE2EUsers();
  console.log(`e2e teardown removed ${JSON.stringify({ ...removed, users })}`);

  await rm(CREDS_FILE, { force: true });
  await rm(ADMIN_STORAGE_STATE, { force: true });
});
