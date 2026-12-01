import { expect, type Locator, type Page } from "@playwright/test";

export type ContactDetails = {
  name: string;
  email: string;
  /** Visible option label, e.g. "Business website". */
  projectType: string;
  /** Visible option label, e.g. "Not sure yet". */
  budget?: string;
  message: string;
};

export const CONTACT_MESSAGES = {
  success: "Message sent.",
  tooQuick: "That was quick! Give your message a once-over, then send it again.",
  fixFields: "Please fix the highlighted fields.",
  rateLimited: "You've sent a few messages already — please try again in a few minutes.",
} as const;

/** The homepage contact form (#contact). */
export class ContactForm {
  readonly section: Locator;
  readonly name: Locator;
  readonly email: Locator;
  readonly projectType: Locator;
  readonly budget: Locator;
  readonly message: Locator;
  readonly submitButton: Locator;
  readonly success: Locator;
  readonly alert: Locator;
  private readonly startedAt: Locator;

  constructor(readonly page: Page) {
    this.section = page.locator("#contact");
    this.name = this.section.getByLabel("Name", { exact: true });
    this.email = this.section.getByLabel("Email", { exact: true });
    this.projectType = this.section.getByLabel("What do you need?");
    this.budget = this.section.getByLabel("Budget");
    this.message = this.section.getByLabel("Tell me about the project");
    this.submitButton = this.section.getByRole("button", { name: "Send message" });
    this.success = this.section.getByRole("status").filter({ hasText: CONTACT_MESSAGES.success });
    this.alert = this.section.getByRole("alert");
    this.startedAt = this.section.locator('input[name="startedAt"]');
  }

  /** Opens the homepage at the form and waits for hydration (the form stamps its load time). */
  async open(query = "") {
    await this.page.goto(`/${query}#contact`);
    // A goto that only changes the hash doesn't reload, which would leave a previous
    // "Message sent" panel in place; reload so the form starts fresh every time.
    await this.page.reload();
    await this.waitUntilReady();
  }

  async waitUntilReady() {
    await expect(this.startedAt).toHaveValue(/^\d+$/);
  }

  async fill(details: ContactDetails) {
    await this.name.fill(details.name);
    await this.email.fill(details.email);
    await this.projectType.selectOption({ label: details.projectType });
    if (details.budget) await this.budget.selectOption({ label: details.budget });
    await this.message.fill(details.message);
  }

  /**
   * The server rejects forms sent less than 3s after they loaded (a bot check). Rather than sleep
   * for 3s in every test, move the load timestamp back as if the visitor had spent a while typing.
   * `submitTooQuickly` covers the check itself.
   */
  async pretendVisitorTookTheirTime() {
    await this.waitUntilReady();
    await this.startedAt.evaluate((input: HTMLInputElement) => {
      input.value = String(Date.now() - 10_000);
    });
  }

  async submit() {
    await this.pretendVisitorTookTheirTime();
    await this.submitButton.click();
  }

  async submitTooQuickly() {
    await this.waitUntilReady();
    await this.submitButton.click();
  }

  /** Fills and sends a valid message, then waits for the success panel. */
  async send(details: ContactDetails) {
    await this.fill(details);
    await this.submit();
    await expect(this.success).toBeVisible();
  }

  /** A field error is shown and wired to the control for screen readers. */
  async expectFieldError(field: Locator, message: string) {
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toHaveAccessibleDescription(message);
  }
}

export function validContact(overrides: Partial<ContactDetails> = {}): ContactDetails {
  return {
    name: "Pat Example",
    email: "pat@example.test",
    projectType: "Business website",
    budget: "Not sure yet",
    message: "We need a new website for our bakery with online ordering.",
    ...overrides,
  };
}
