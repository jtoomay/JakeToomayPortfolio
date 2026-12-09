import { expect, test } from "../support/fixtures";
import { enableDraftMode, mockBackend, SEED_PROJECT } from "../support/mock-backend";
import { SELECTED_WORK_HEADING } from "../support/pages/home-page";

test("/work lists published projects and links to each one", async ({ page, work }) => {
  expect(await work.titles()).toContain(SEED_PROJECT.title);

  await page.getByRole("link", { name: SEED_PROJECT.title }).click();
  await expect(page).toHaveURL(new RegExp(`/work/${SEED_PROJECT.slug}$`));
  await expect(work.projectHeading(SEED_PROJECT.title)).toBeVisible();
  await expect(page.getByRole("list", { name: "Tags" })).toBeVisible();
  // The image, or the branded placeholder that stands in for it, is labelled with the title.
  await expect(page.getByRole("img", { name: SEED_PROJECT.title })).toBeVisible();

  await page.getByRole("link", { name: "All work" }).click();
  await expect(page).toHaveURL(/\/work$/);
});

test("an unknown project slug shows the 404 page", async ({ page, work }) => {
  await work.gotoProject("no-such-project");
  await expect(work.notFoundHeading).toBeVisible();
  await expect(page.getByText("This page doesn't exist, or it moved.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
  // The page streams, so the status is already 200 when notFound() runs (a documented Next.js
  // trade-off). Next marks it noindex instead, which keeps the soft 404 out of search results.
  // (Next emits the tag more than once; any count above zero keeps the page out of the index.)
  await expect(page.locator('meta[name="robots"][content="noindex"]').first()).toBeAttached();
});

test.describe("an unknown top-level path", () => {
  // Chrome logs every 4xx document load as a console error; that's the point of this test.
  test.use({ allowedConsoleErrors: [/status of 404 \(Not Found\)/] });

  test("returns a real 404", async ({ page }) => {
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
  });
});

test.describe("with no published projects", () => {
  test.afterEach(async () => {
    await mockBackend.reset();
  });

  test("/work shows the empty state and the homepage hides Selected work", async ({
    page,
    context,
    work,
  }) => {
    // /work is prerendered from cached data at build time, so emptying the mock DB alone would
    // change nothing. Draft mode renders this request from the live mock DB without touching the cache.
    await enableDraftMode(context);
    await mockBackend.reset({ empty: true });

    expect(await work.titles()).toEqual([]);
    await expect(work.emptyState).toBeVisible();
    await expect(page.getByRole("link", { name: "Book a free consult" }).first()).toBeVisible();

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("region", { name: SELECTED_WORK_HEADING })).toHaveCount(0);
  });
});
