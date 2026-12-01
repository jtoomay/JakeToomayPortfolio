import { randomBytes, randomInt } from "node:crypto";
import { test as base } from "@playwright/test";
import { E2E_PREFIX } from "./env";
import { ContactForm } from "./pages/contact-form";
import { HomePage } from "./pages/home-page";
import { WorkPage } from "./pages/work-page";

/** A unique, e2e-tagged token for names, titles and slugs, e.g. "e2e-k3x9q2ab". */
export function e2eId(): string {
  return `${E2E_PREFIX}${randomBytes(5).toString("hex")}`;
}

function randomClientIp() {
  return `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;
}

type Fixtures = {
  /** The client IP the app sees for this test (sent as x-forwarded-for). */
  clientIp: string;
  home: HomePage;
  contactForm: ContactForm;
  work: WorkPage;
};

export const test = base.extend<Fixtures>({
  clientIp: async ({}, provide) => {
    await provide(randomClientIp());
  },
  // The contact form rate-limits 3 messages per 10 minutes per IP hash, and every request from the
  // test runner comes from localhost. The app hashes the first x-forwarded-for entry
  // (src/actions/contact.ts) and Next keeps an incoming header, so each test gets its own "visitor".
  extraHTTPHeaders: async ({ extraHTTPHeaders, clientIp }, provide) => {
    await provide({ ...extraHTTPHeaders, "x-forwarded-for": clientIp });
  },
  home: async ({ page }, provide) => {
    await provide(new HomePage(page));
  },
  contactForm: async ({ page }, provide) => {
    await provide(new ContactForm(page));
  },
  work: async ({ page }, provide) => {
    await provide(new WorkPage(page));
  },
});

export { expect } from "@playwright/test";
