import { renderUi, type User } from "@test/render";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { contactHref, nav, site } from "@/lib/site";
import { MobileDrawer } from "./mobile-drawer";

function renderDrawer() {
  const result = renderUi(<MobileDrawer />);
  const openButton = screen.getByRole("button", { name: "Open menu" });
  const dialog = document.getElementById("mobile-drawer") as HTMLDialogElement;
  return { ...result, openButton, dialog };
}

async function openDrawer() {
  const result = renderDrawer();
  await result.user.click(result.openButton);
  return result;
}

describe("MobileDrawer", () => {
  it("starts closed", () => {
    const { openButton, dialog } = renderDrawer();

    expect(openButton).toHaveAttribute("aria-expanded", "false");
    expect(openButton).toHaveAttribute("aria-controls", "mobile-drawer");
    expect(dialog).not.toHaveAttribute("open");
  });

  it("opens as a modal dialog", async () => {
    const { openButton, dialog } = await openDrawer();

    expect(dialog.showModal).toHaveBeenCalled();
    expect(dialog).toHaveAttribute("open");
    expect(openButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog", { name: "Menu" })).toBeInTheDocument();
  });

  it("lists every nav link, the consult CTA and the email", async () => {
    await openDrawer();
    const menu = screen.getByRole("navigation", { name: "Mobile" });

    for (const item of nav) {
      expect(screen.getByRole("link", { name: new RegExp(item.label) })).toHaveAttribute("href", item.href);
    }
    expect(menu.querySelectorAll("a")).toHaveLength(nav.length);
    expect(screen.getByRole("link", { name: /free consultation/i })).toHaveAttribute("href", contactHref);
    expect(screen.getByRole("link", { name: site.email })).toHaveAttribute("href", `mailto:${site.email}`);
  });

  it.each<[string, (user: User) => Promise<void>]>([
    ["the close button", (user) => user.click(screen.getByRole("button", { name: "Close menu" }))],
    ["Escape", (user) => user.keyboard("{Escape}")],
    ["a nav link", (user) => user.click(screen.getByRole("link", { name: /Pricing/ }))],
    ["the backdrop", (user) => user.click(document.getElementById("mobile-drawer")!)],
  ])("closes with %s", async (_label, close) => {
    const { user, openButton, dialog } = await openDrawer();

    await close(user);

    expect(dialog).not.toHaveAttribute("open");
    expect(openButton).toHaveAttribute("aria-expanded", "false");
  });

  it("stays open when clicking inside the panel", async () => {
    const { user, dialog } = await openDrawer();

    await user.click(screen.getByRole("navigation", { name: "Mobile" }));

    expect(dialog).toHaveAttribute("open");
  });
});
