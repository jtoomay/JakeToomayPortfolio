import { readFileSync } from "node:fs";
import { CREDS_FILE, type Creds, type E2EUser } from "./env";

/** Credentials written by e2e/global-setup.ts (random passwords, regenerated every run). */
export function credsFor(user: E2EUser): Creds[E2EUser] {
  const creds = JSON.parse(readFileSync(CREDS_FILE, "utf8")) as Creds;
  return creds[user];
}
