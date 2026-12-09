import { expect, type Locator, type Page } from "@playwright/test";

export const WORK_HEADING = "Built for businesses that needed it to work.";
export const WORK_EMPTY = "Case studies coming soon — book a free consult to be the first.";

/** /work and /work/[slug] */
export class WorkPage {
  readonly projectTitles: Locator;
  readonly emptyState: Locator;
  readonly notFoundHeading: Locator;

  constructor(readonly page: Page) {
    this.projectTitles = page.getByRole("main").getByRole("heading", { level: 3 });
    // Scoped to <main> like the titles: while /work streams in, React parks the resolved
    // Suspense content in a hidden <div> at the end of <body> before moving it into place,
    // so a page-wide match can briefly find the message twice (strict-mode violation).
    this.emptyState = page.getByRole("main").getByText(WORK_EMPTY);
    this.notFoundHeading = page.getByRole("heading", { name: "404" });
  }

  async goto() {
    await this.page.goto("/work");
    await expect(this.page.getByRole("heading", { name: WORK_HEADING, level: 1 })).toBeVisible();
    // The grid streams in after the heading.
    await expect(this.projectTitles.first().or(this.emptyState)).toBeVisible();
  }

  /** Project titles in the order /work shows them. */
  async titles(): Promise<string[]> {
    await this.goto();
    return this.projectTitles.allInnerTexts();
  }

  async gotoProject(slug: string) {
    await this.page.goto(`/work/${slug}`);
  }

  projectHeading(title: string): Locator {
    return this.page.getByRole("heading", { name: title, level: 1 });
  }
}
