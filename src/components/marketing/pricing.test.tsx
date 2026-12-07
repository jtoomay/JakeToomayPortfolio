import { renderUi } from "@test/render";
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { pricing, supportPolicy } from "@/lib/site";
import { Pricing } from "./pricing";

const card = (name: string) => screen.getByRole("heading", { level: 3, name }).closest("article")!;

describe("Pricing", () => {
  it("renders a labelled section with every tier", () => {
    renderUi(<Pricing />);

    expect(screen.getByRole("region", { name: "Straightforward pricing." })).toHaveAttribute("id", "pricing");
    expect(screen.getAllByRole("article")).toHaveLength(pricing.tiers.length);
    expect(screen.getByText(pricing.note)).toBeInTheDocument();
  });

  it("states the free-fix window and hourly rate after launch", () => {
    renderUi(<Pricing />);

    expect(screen.getByText(supportPolicy.summary)).toBeInTheDocument();
    expect(screen.queryByText(/no hourly/i)).not.toBeInTheDocument();
  });

  it.each(pricing.tiers.map((tier) => [tier.name, tier] as const))(
    "%s links its CTA to the contact form with its project type",
    (name, tier) => {
      renderUi(<Pricing />);
      const tierCard = within(card(name));

      expect(tierCard.getByRole("link", { name: tier.cta })).toHaveAttribute(
        "href",
        `/?type=${tier.projectType}#contact`,
      );
      expect(tierCard.getByText(tier.price)).toBeInTheDocument();
      expect(tierCard.getByRole("list", { name: `${name} includes` }).children).toHaveLength(
        tier.includes.length,
      );
    },
  );

  it("marks only the featured tier", () => {
    renderUi(<Pricing />);

    const badges = screen.getAllByText("Best place to start");
    expect(badges).toHaveLength(1);
    expect(card("Website")).toContainElement(badges[0]);
  });
});
