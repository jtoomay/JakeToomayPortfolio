import { expect, type Locator, type Page } from "@playwright/test";

/** /admin/login */
export class LoginPage {
  readonly email: Locator;
  readonly password: Locator;
  readonly submitButton: Locator;
  readonly alert: Locator;

  constructor(readonly page: Page) {
    this.email = page.getByLabel("Email");
    this.password = page.getByLabel("Password");
    this.submitButton = page.getByRole("button", { name: "Sign in" });
    // Scoped to <main>: Next's route announcer is also role="alert".
    this.alert = page.getByRole("main").getByRole("alert");
  }

  async goto() {
    await this.page.goto("/admin/login");
    await expect(this.page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  }

  async signIn(email: string, password: string) {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submitButton.click();
  }
}

/** Two-step delete: the first click arms the button, the second confirms. */
async function confirmDelete(scope: Page | Locator, label: string) {
  await scope.getByRole("button", { name: label, exact: true }).click();
  await scope.getByRole("button", { name: "Yes, delete" }).click();
}

/** /admin (inbox) and /admin/inbox/[id] */
export class InboxPage {
  constructor(readonly page: Page) {}

  async goto(filter: "All" | "New" | "Read" | "Archived" = "All") {
    await this.page.goto(filter === "All" ? "/admin" : `/admin?status=${filter.toLowerCase()}`);
    await expect(this.page.getByRole("heading", { name: "Inbox", level: 1 })).toBeVisible();
  }

  /** The inbox card for a message, found by the sender's (unique, e2e-tagged) name. */
  message(senderName: string): Locator {
    return this.page.getByRole("link").filter({ hasText: senderName });
  }

  async open(senderName: string) {
    await this.message(senderName).click();
    await expect(this.page.getByRole("heading", { name: senderName, level: 1 })).toBeVisible();
  }

  button(name: string): Locator {
    return this.page.getByRole("button", { name, exact: true });
  }

  async deleteOpenMessage() {
    await confirmDelete(this.page, "Delete");
    await expect(this.page).toHaveURL(/\/admin$/);
  }
}

export type NewProject = {
  title: string;
  summary: string;
  description: string;
  tags: string;
  imagePath?: string;
  published?: boolean;
  featured?: boolean;
};

/** /admin/projects, /admin/projects/new and /admin/projects/[id] */
export class ProjectsAdminPage {
  constructor(readonly page: Page) {}

  async goto() {
    await this.page.goto("/admin/projects");
    await expect(this.page.getByRole("heading", { name: "Projects", level: 1 })).toBeVisible();
  }

  /** The list card for a project, found by its (unique) title. */
  card(title: string): Locator {
    return this.page
      .getByRole("article")
      .filter({ has: this.page.getByRole("link", { name: title, exact: true }) });
  }

  /** Titles in the order the admin list shows them, once the list has streamed in. */
  async titles(): Promise<string[]> {
    const headings = this.page.getByRole("article").getByRole("heading", { level: 2 });
    await expect(headings.first()).toBeVisible();
    return headings.allInnerTexts();
  }

  /** A status tag on the project's card (Published, Draft, Featured). */
  tag(title: string, label: "Published" | "Draft" | "Featured"): Locator {
    return this.card(title).getByText(label, { exact: true });
  }

  async create(project: NewProject) {
    await this.page.goto("/admin/projects/new");
    const form = this.page
      .locator("form")
      .filter({ has: this.page.getByRole("button", { name: "Create project" }) });

    await form.getByLabel("Title").fill(project.title);
    await form.getByLabel("Summary").fill(project.summary);
    await form.getByLabel("Description").fill(project.description);
    await form.getByLabel("Tags").fill(project.tags);
    if (project.imagePath) {
      await form.getByLabel("Image", { exact: true }).setInputFiles(project.imagePath);
      await expect(form.getByRole("img", { name: "Project image preview" })).toBeVisible();
    }
    if (project.published) await form.getByLabel("Published (visible on the site)").check();
    if (project.featured) await form.getByLabel("Featured on the homepage").check();

    await form.getByRole("button", { name: "Create project" }).click();
    await expect(this.page).toHaveURL(/\/admin\/projects$/);
    await expect(this.card(project.title)).toBeVisible();
  }

  async moveUp(title: string) {
    await this.card(title)
      .getByRole("button", { name: `Move ${title} up` })
      .click();
  }

  async toggle(title: string, action: "Publish" | "Unpublish" | "Feature" | "Unfeature") {
    const card = this.card(title);
    await card.getByRole("button", { name: action, exact: true }).click();
    const opposite = {
      Publish: "Unpublish",
      Unpublish: "Publish",
      Feature: "Unfeature",
      Unfeature: "Feature",
    }[action];
    await expect(card.getByRole("button", { name: opposite, exact: true })).toBeVisible();
  }

  async delete(title: string) {
    await this.card(title).getByRole("link", { name: "Edit" }).click();
    await expect(this.page.getByRole("heading", { name: "Edit project", level: 1 })).toBeVisible();
    await confirmDelete(this.page, "Delete project");
    await expect(this.page).toHaveURL(/\/admin\/projects$/);
    await expect(this.card(title)).toHaveCount(0);
  }
}

export type NewTestimonial = { quote: string; name: string; role: string; published?: boolean };

/** /admin/testimonials */
export class TestimonialsAdminPage {
  constructor(readonly page: Page) {}

  async goto() {
    await this.page.goto("/admin/testimonials");
    await expect(this.page.getByRole("heading", { name: "Testimonials", level: 1 })).toBeVisible();
  }

  card(name: string): Locator {
    return this.page.getByRole("article").filter({ hasText: name });
  }

  /** The card's status tag. Exact match, so it skips the hidden edit form's "Published (…)" label. */
  tag(name: string, label: "Published" | "Draft"): Locator {
    return this.card(name).getByText(label, { exact: true });
  }

  async add(testimonial: NewTestimonial) {
    const addSection = this.page.locator("details").filter({ hasText: "Add a testimonial" }).first();
    // The add form starts open only when there are no testimonials yet.
    if ((await addSection.getAttribute("open")) === null) {
      await addSection.getByText("Add a testimonial").click();
    }
    await addSection.getByLabel("Quote").fill(testimonial.quote);
    await addSection.getByLabel("Name").fill(testimonial.name);
    await addSection.getByLabel("Role / company").fill(testimonial.role);
    if (testimonial.published) await addSection.getByLabel("Published (visible on the site)").check();
    await addSection.getByRole("button", { name: "Add testimonial" }).click();
    await expect(this.card(testimonial.name)).toBeVisible();
  }

  async delete(name: string) {
    const card = this.card(name);
    await card.getByText("Edit", { exact: true }).click();
    await confirmDelete(card, "Delete testimonial");
    await expect(this.card(name)).toHaveCount(0);
  }
}

/** The admin shell's sign-out button (top bar on phones, sidebar on desktop). */
export function signOutButton(page: Page): Locator {
  return page.getByRole("button", { name: "Sign out" });
}
