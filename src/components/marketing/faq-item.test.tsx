import { renderUi } from "@test/render";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FaqItem } from "./faq-item";

function renderFaq() {
  const result = renderUi(<FaqItem question="Who owns the code?" answer="You do." />);
  const button = screen.getByRole("button", { name: "Who owns the code?" });
  const panel = screen.getByText("You do.").parentElement!;
  return { ...result, button, panel };
}

describe("FaqItem", () => {
  it("starts collapsed, with the answer in the HTML but inert", () => {
    const { button, panel } = renderFaq();

    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveAttribute("aria-controls", panel.id);
    expect(panel).toHaveAttribute("inert");
  });

  it("labels the answer region with its question", () => {
    renderFaq();
    expect(screen.getByRole("region", { hidden: true })).toHaveAccessibleName("Who owns the code?");
  });

  it("toggles open and closed", async () => {
    const { user, button, panel } = renderFaq();

    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(panel).not.toHaveAttribute("inert");

    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(panel).toHaveAttribute("inert");
  });

  it("works from the keyboard", async () => {
    const { user, button } = renderFaq();

    await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(button).toHaveAttribute("aria-expanded", "true");
  });
});
