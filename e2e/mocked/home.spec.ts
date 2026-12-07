import type { Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import { SEED_PROJECT } from "../support/mock-backend";
import { HOME_SECTIONS, SELECTED_WORK_HEADING, TESTIMONIALS_HEADING } from "../support/pages/home-page";

test("every homepage section renders", async ({ home }) => {
  await home.goto();

  await expect(home.heroHeading).toHaveText(/Your business deserves software that\s+works as hard as you do\./);
  for (const heading of Object.values(HOME_SECTIONS)) {
    await expect(home.section(heading), heading).toBeAttached();
  }

  // Database-backed: the seed has one featured project and no published testimonials.
  await expect(home.section(SELECTED_WORK_HEADING).getByRole("link", { name: SEED_PROJECT.title })).toBeVisible();
  await expect(home.section(TESTIMONIALS_HEADING)).toHaveCount(0);
});

test("the footer credits Jake in Overland Park", async ({ home, page }) => {
  await home.goto();

  await expect(page.getByRole("contentinfo")).toContainText("Built by Jake in Overland Park, KS");
});

test("pages don't scroll sideways on a 375px phone", async ({ home, page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of ["/", "/work", `/work/${SEED_PROJECT.slug}`]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await home.hasHorizontalOverflow(), path).toBe(false);
  }
});

test("the theme toggle switches themes and remembers the choice", async ({ home, page }) => {
  await home.goto();
  // next-themes follows the OS preference (light in Playwright) until the visitor picks one.
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  await home.themeToggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await home.themeToggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test.describe("hero background motion", () => {
  // The packets and aurora are decorative (aria-hidden), so there's no accessible locator for them.
  const packets = (page: Page) => page.locator(".signal-grid .sg-packet");
  const aurora = (page: Page) => page.locator(".signal-grid .sg-aurora").first();

  test("animates by default", async ({ home, page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await home.goto();
    await expect(packets(page).first()).toBeVisible();
    await expect(aurora(page)).not.toHaveCSS("animation-name", "none");
  });

  test("stops moving when the visitor prefers reduced motion", async ({ home, page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await home.goto();
    for (const packet of await packets(page).all()) await expect(packet).toBeHidden();
    await expect(aurora(page)).toHaveCSS("animation-name", "none");
  });
});

test("Google Analytics isn't loaded when no measurement ID is set", async ({ home, page }) => {
  const analyticsRequests: string[] = [];
  page.on("request", (request) => {
    if (/googletagmanager|google-analytics/.test(request.url())) analyticsRequests.push(request.url());
  });

  await home.goto();
  await expect(page.locator('script[src*="googletagmanager"]')).toHaveCount(0);
  expect(analyticsRequests).toEqual([]);
});
