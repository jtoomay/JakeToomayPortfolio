// @vitest-environment node
import { describe, expect, it } from "vitest";
import { PROJECT_TYPES } from "./contact-options";
import { carePlan, contactHref, contactHrefFor, faq, nav, pricing, process, supportPolicy } from "./site";

const projectTypeValues: readonly string[] = PROJECT_TYPES.map((option) => option.value);

describe("contactHrefFor", () => {
  it("links to the contact form with the project type preselected", () => {
    expect(contactHrefFor("web-app")).toBe("/?type=web-app#contact");
  });

  it("points at the same anchor as the plain contact link", () => {
    expect(contactHrefFor("website").endsWith(contactHref.replace("/", ""))).toBe(true);
  });
});

describe("pricing tiers", () => {
  it("each map to a real contact form project type", () => {
    for (const tier of pricing.tiers) {
      expect(projectTypeValues).toContain(tier.projectType);
    }
  });

  it("feature exactly one tier", () => {
    expect(pricing.tiers.filter((tier) => "featured" in tier && tier.featured)).toHaveLength(1);
  });
});

describe("content", () => {
  it("has unique nav links and FAQ questions", () => {
    expect(new Set(nav.map((item) => item.href)).size).toBe(nav.length);
    expect(new Set(faq.map((item) => item.question)).size).toBe(faq.length);
  });
});

describe("support policy", () => {
  it("promises free fixes for 7 days, then an hourly rate", () => {
    expect(supportPolicy.freeFixDays).toBe(7);
    expect(supportPolicy.summary).toMatch(/within 7 days of launch are fixed for free/);
    expect(supportPolicy.summary).toMatch(/affordable hourly rate/);
  });

  it("is repeated in the post-launch FAQ and launch step, and nothing promises no hourly billing", () => {
    const edits = faq.find((item) => item.question === "Can I make edits after launch?");
    expect(edits?.answer).toContain(supportPolicy.summary);

    const launch = process.find((step) => step.title === "Launch & support");
    expect(launch?.description).toMatch(/first 7 days are fixed free/);
    expect(launch?.description).toMatch(/affordable hourly rate/);

    for (const item of faq) expect(item.answer).not.toMatch(/no hourly/i);
  });
});

describe("care plan", () => {
  it("costs $100 a month and includes hosting and same-day priority support", () => {
    expect(`${carePlan.price}${carePlan.period}`).toBe("$100/month");
    expect(carePlan.includes).toContain("Hosting included");
    expect(carePlan.promise).toMatch(/drop everything/);
    expect(carePlan.promise).toMatch(/same day/);
  });

  it("is reflected in the hosting FAQ, the edits FAQ and the launch step", () => {
    const hosting = faq.find((item) => item.question === "Do you handle hosting?");
    expect(hosting?.answer).toMatch(/\$100\/month Care Plan, hosting is included/);
    // Clients without the plan still pay hosting at cost.
    expect(hosting?.answer).toMatch(/no markup/);

    const edits = faq.find((item) => item.question === "Can I make edits after launch?");
    expect(edits?.answer).toMatch(/included with the \$100\/month Care Plan/);

    const launch = process.find((step) => step.title === "Launch & support");
    expect(launch?.description).toMatch(/\$100\/month Care Plan for hosting and priority support/);
  });
});
