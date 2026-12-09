import { expect, test } from "../support/fixtures";
import { HOME_SECTIONS } from "../support/pages/home-page";
import { WORK_HEADING } from "../support/pages/work-page";

test("nav links jump to their homepage sections", async ({ home, page, isMobile }) => {
  await home.goto();

  await home.navigateTo("Pricing", isMobile);
  await expect(page).toHaveURL(/\/#pricing$/);
  await expect(page.getByRole("heading", { name: HOME_SECTIONS.pricing })).toBeInViewport();

  await home.navigateTo("FAQ", isMobile);
  await expect(page).toHaveURL(/\/#faq$/);
  await expect(page.getByRole("heading", { name: HOME_SECTIONS.faq })).toBeInViewport();

  await home.navigateTo("Work", isMobile);
  await expect(page).toHaveURL(/\/work$/);
  await expect(page.getByRole("heading", { name: WORK_HEADING, level: 1 })).toBeVisible();
});

test.describe("mobile drawer", () => {
  test.skip(({ isMobile }) => !isMobile, "The drawer only exists below the lg breakpoint.");

  test("opens, closes with the close button and with Escape", async ({ home, page }) => {
    await home.goto();
    await expect(home.primaryNav).toBeHidden();

    await home.openDrawer();
    await expect(home.drawer.getByRole("link")).toContainText([
      "Work",
      "Services",
      "Pricing",
      "Process",
      "FAQ",
    ]);
    await home.drawer.getByRole("button", { name: "Close menu" }).click();
    await expect(home.drawer).toBeHidden();
    await expect(home.openMenuButton).toHaveAttribute("aria-expanded", "false");

    await home.openDrawer();
    await page.keyboard.press("Escape");
    await expect(home.drawer).toBeHidden();
  });

  test("its consultation button goes to the contact form", async ({ home, page }) => {
    await home.goto();
    await home.openDrawer();
    await home.drawer.getByRole("link", { name: "Book your free consultation" }).click();
    await expect(home.drawer).toBeHidden();
    await expect(page).toHaveURL(/\/#contact$/);
  });
});

test.describe("desktop nav", () => {
  test.skip(({ isMobile }) => isMobile, "Desktop only.");

  test("shows the links inline and hides the menu button", async ({ home }) => {
    await home.goto();
    await expect(home.primaryNav.getByRole("link")).toHaveText([
      "Work",
      "Services",
      "Pricing",
      "Process",
      "FAQ",
    ]);
    await expect(home.openMenuButton).toBeHidden();
  });
});
