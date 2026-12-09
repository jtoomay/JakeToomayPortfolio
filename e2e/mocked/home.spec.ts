import type { Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import { enableDraftMode, mockBackend, SEED_PROJECT } from "../support/mock-backend";
import { HOME_SECTIONS, SELECTED_WORK_HEADING, TESTIMONIALS_HEADING } from "../support/pages/home-page";

test("every homepage section renders", async ({ home }) => {
  await home.goto();

  await expect(home.heroHeading).toHaveText(
    /Your business deserves software that\s+works as hard as you do\./,
  );
  await expect(home.page.getByText("Overland Park, KS · Serving the Kansas City metro")).toBeVisible();
  for (const heading of Object.values(HOME_SECTIONS)) {
    await expect(home.section(heading), heading).toBeAttached();
  }

  const carePlan = home.section(HOME_SECTIONS.pricing).getByRole("article", { name: "Care Plan" });
  await carePlan.scrollIntoViewIfNeeded();
  await expect(carePlan).toBeVisible();
  await expect(carePlan.getByText("$100")).toBeVisible();
  await expect(carePlan.getByText("Hosting included")).toBeVisible();

  // Database-backed: the seed has one featured project and no published testimonials.
  await expect(
    home.section(SELECTED_WORK_HEADING).getByRole("link", { name: SEED_PROJECT.title }),
  ).toBeVisible();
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

test("the site defaults to dark, and the toggle switches theme and browser bar color", async ({
  home,
  page,
}) => {
  const html = page.locator("html");
  const themeColor = page.locator('meta[name="theme-color"]');

  await home.goto();
  // Dark is the default even though Playwright's OS preference is light.
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(themeColor).toHaveAttribute("content", "#0b0709");

  await home.themeToggle.click();
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(themeColor).toHaveAttribute("content", "#fbf7f5");

  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(themeColor).toHaveAttribute("content", "#fbf7f5");

  await home.themeToggle.click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(themeColor).toHaveAttribute("content", "#0b0709");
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

test.describe("when the database is unreachable", () => {
  test.afterEach(async () => {
    await mockBackend.setOutage(false);
  });

  test("the homepage and /work still render, without the database sections", async ({
    page,
    context,
    home,
    work,
  }) => {
    // Draft mode renders from the (now failing) mock DB instead of the prerendered cache.
    await enableDraftMode(context);
    await mockBackend.setOutage(true);

    await home.goto();
    await expect(home.heroHeading).toBeVisible();
    for (const heading of Object.values(HOME_SECTIONS)) {
      await expect(home.section(heading), heading).toBeAttached();
    }
    await expect(home.section(SELECTED_WORK_HEADING)).toHaveCount(0);
    await expect(home.section(TESTIMONIALS_HEADING)).toHaveCount(0);

    expect(await work.titles()).toEqual([]);
    await expect(work.emptyState).toBeVisible();
    // Degrades quietly: no error page. (Next's empty route announcer also has role="alert".)
    await expect(page.getByText("Something went wrong")).toHaveCount(0);
  });
});
