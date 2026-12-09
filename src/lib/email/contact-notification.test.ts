// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  type ContactNotification,
  escapeHtml,
  formatReceivedAt,
  renderContactNotification,
} from "./contact-notification";

const RECEIVED = new Date("2026-12-09T20:14:00Z"); // 2:14 PM in Kansas City

function submission(overrides: Partial<ContactNotification> = {}): ContactNotification {
  return {
    id: "6f1c2a52-8f4e-4d3a-9a51-2b7f0c1d9e11",
    name: "Ada Lovelace",
    email: "ada@example.com",
    projectType: "web-app",
    budget: "10k-25k",
    message: "I need an ordering app for my bakery.\nWe open at 6am.",
    receivedAt: RECEIVED,
    ...overrides,
  };
}

const render = (overrides?: Partial<ContactNotification>) =>
  renderContactNotification(submission(overrides), "https://toomay.dev");

describe("escapeHtml", () => {
  it("escapes every character that could open a tag or break an attribute", () => {
    expect(escapeHtml(`<a href="x" onclick='y'>&</a>`)).toBe(
      "&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;/a&gt;",
    );
  });
});

describe("formatReceivedAt", () => {
  it("shows Central time", () => {
    expect(formatReceivedAt(RECEIVED)).toBe("Wed, Dec 9, 2:14 PM CST");
  });
});

describe("renderContactNotification", () => {
  it("names the sender and project in the subject", () => {
    expect(render().subject).toBe("New inquiry from Ada Lovelace: Web app");
  });

  it("keeps line breaks in a name out of the subject", () => {
    expect(render({ name: "Ada\r\nBcc: x@evil.test" }).subject).toBe(
      "New inquiry from Ada Bcc: x@evil.test: Web app",
    );
  });

  it("shows readable labels, the time, and the message with its line breaks", () => {
    const { html } = render();

    expect(html).toContain("New inquiry from Ada Lovelace</h1>");
    expect(html).toContain(">Web app</td>");
    expect(html).toContain(">$10k – $25k</td>");
    expect(html).toContain(">Wed, Dec 9, 2:14 PM CST</td>");
    expect(html).toContain("I need an ordering app for my bakery.<br>We open at 6am.");
  });

  it("puts the start of the message in the inbox preview", () => {
    const long = `${"word ".repeat(40)}end`;
    const { html } = render({ message: long });

    expect(html).toContain(`>${"word ".repeat(20)}word…</div>`);
    expect(render().html).toContain("I need an ordering app for my bakery. We open at 6am.</div>");
    expect(render({ message: "x".repeat(200) }).html).toContain(`>${"x".repeat(108)}…</div>`);
  });

  it("offers a one-click reply and a link to the message in the admin inbox", () => {
    const { html } = render();

    expect(html).toContain(
      'href="mailto:ada@example.com?subject=Re%3A%20Your%20web%20app%20inquiry"',
    );
    expect(html).toContain(">Reply to Ada</a>");
    expect(html).toContain(
      'href="https://toomay.dev/admin/inbox/6f1c2a52-8f4e-4d3a-9a51-2b7f0c1d9e11"',
    );
  });

  it("leaves out the budget row when none was chosen", () => {
    const { html, text } = render({ budget: null });

    expect(html).not.toContain(">Budget</td>");
    expect(text).not.toContain("Budget:");
  });

  it("leaves out the inbox link when the row id is unknown", () => {
    const { html, text } = render({ id: null });

    expect(html).not.toContain("Open in admin inbox");
    expect(text).not.toContain("admin inbox");
  });

  it("escapes everything the visitor typed", () => {
    const { html } = render({
      name: `<script>alert("hi")</script>`,
      message: `<img src=x onerror=alert(1)> & more text here`,
    });

    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;alert(&quot;hi&quot;)&lt;/script&gt;");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt; &amp; more text here");
  });

  it("falls back to the raw value for an unknown project type", () => {
    expect(render({ projectType: "rocket" }).subject).toBe("New inquiry from Ada Lovelace: rocket");
  });

  it("defaults to the production site URL", () => {
    expect(renderContactNotification(submission()).html).toContain("https://toomay.dev/admin/inbox/");
  });

  it("includes a plain-text version", () => {
    expect(render().text).toBe(
      [
        "New inquiry from Ada Lovelace",
        "ada@example.com",
        "",
        "Project: Web app",
        "Budget: $10k – $25k",
        "Received: Wed, Dec 9, 2:14 PM CST",
        "",
        "I need an ordering app for my bakery.\nWe open at 6am.",
        "",
        "Open in admin inbox: https://toomay.dev/admin/inbox/6f1c2a52-8f4e-4d3a-9a51-2b7f0c1d9e11",
        "Reply to this email to answer Ada directly.",
      ].join("\n"),
    );
  });
});
