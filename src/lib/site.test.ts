// @vitest-environment node
import { describe, expect, it } from "vitest";
import { PROJECT_TYPES } from "./contact-options";
import { contactHref, contactHrefFor, faq, nav, pricing } from "./site";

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
