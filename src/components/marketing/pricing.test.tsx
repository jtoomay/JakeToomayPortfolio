import { renderUi } from "@test/render";
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { carePlan, contactHref, pricing, supportPolicy } from "@/lib/site";
import { Pricing } from "./pricing";

const card = (name: string) => screen.getByRole("heading", { level: 3, name }).closest("article")!;

describe("Pricing", () => {
  it("renders a labelled section with every tier and the Care Plan", () => {
    renderUi(<Pricing />);

    expect(screen.getByRole("region", { name: "Straightforward pricing." })).toHaveAttribute("id", "pricing");
    expect(screen.getAllByRole("article")).toHaveLength(pricing.tiers.length + 1);
    expect(screen.getByText(pricing.note)).toBeInTheDocument();
  });

  describe("Care Plan", () => {
    it("shows the monthly price, the same-day promise and that hosting is included", () => {
      renderUi(<Pricing />);
      const plan = within(screen.getByRole("article", { name: carePlan.name }));

      expect(plan.getByText("$100")).toBeInTheDocument();
      expect(plan.getByText("/month")).toBeInTheDocument();
      expect(plan.getByText(carePlan.promise)).toHaveTextContent(/drop everything.*same day/);
      expect(plan.getByText("Hosting included")).toBeInTheDocument();
      expect(plan.getByText(carePlan.note)).toBeInTheDocument();
    });

    it("lists everything the plan includes", () => {
      renderUi(<Pricing />);
      const list = screen.getByRole("list", { name: `${carePlan.name} includes` });

      expect(
        within(list)
          .getAllByRole("listitem")
          .map((item) => item.textContent),
      ).toEqual([...carePlan.includes]);
    });

    it("links its CTA to the contact form", () => {
      renderUi(<Pricing />);
      const plan = within(screen.getByRole("article", { name: carePlan.name }));

      expect(plan.getByRole("link", { name: carePlan.cta })).toHaveAttribute("href", contactHref);
    });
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
