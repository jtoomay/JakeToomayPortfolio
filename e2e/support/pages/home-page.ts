import { expect, type Locator, type Page } from "@playwright/test";

/** Headings of the homepage sections that always render (database-backed ones are optional). */
export const HOME_SECTIONS = {
  services: "Whatever your business runs on, I can build it.",
  pricing: "Straightforward pricing.",
  process: "From first call to launch, in four steps.",
  why: "You talk to the person writing the code. No account managers, no handoffs.",
  faq: "Questions, answered.",
  contact: "Tell me what you want to build.",
} as const;

export const SELECTED_WORK_HEADING = "Real projects for real businesses.";
export const TESTIMONIALS_HEADING = "What clients say.";

/** The public marketing shell: hero, sections, site nav, mobile drawer and theme toggle. */
export class HomePage {
  readonly heroHeading: Locator;
  readonly primaryNav: Locator;
  readonly openMenuButton: Locator;
  readonly drawer: Locator;
  readonly themeToggle: Locator;

  constructor(readonly page: Page) {
    this.heroHeading = page.getByRole("heading", { level: 1 });
    this.primaryNav = page.getByRole("navigation", { name: "Primary" });
    this.openMenuButton = page.getByRole("button", { name: "Open menu" });
    this.drawer = page.getByRole("dialog", { name: "Menu" });
    this.themeToggle = page.getByRole("button", { name: "Switch between light and dark theme" });
  }

  async goto(path = "/") {
    await this.page.goto(path);
    await expect(this.heroHeading).toBeVisible();
  }

  /** A <section aria-labelledby> exposed as a named region. */
  section(heading: string): Locator {
    return this.page.getByRole("region", { name: heading, exact: true });
  }

  async openDrawer() {
    await this.openMenuButton.click();
    await expect(this.drawer).toBeVisible();
    await expect(this.openMenuButton).toHaveAttribute("aria-expanded", "true");
  }

  /** Navigates with the desktop nav or the mobile drawer, whichever this viewport shows. */
  async navigateTo(label: string, isMobile: boolean) {
    if (isMobile) {
      await this.openDrawer();
      await this.drawer.getByRole("link", { name: label }).click();
      await expect(this.drawer).toBeHidden();
    } else {
      await this.primaryNav.getByRole("link", { name: label }).click();
    }
  }

  theme(): Promise<string | null> {
    return this.page.locator("html").getAttribute("data-theme");
  }

  async hasHorizontalOverflow(): Promise<boolean> {
    return this.page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
  }
}
