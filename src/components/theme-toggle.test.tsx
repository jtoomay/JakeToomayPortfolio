import { renderUi } from "@test/render";
import { screen } from "@testing-library/react";
import { useTheme } from "next-themes";
import { describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "./theme-toggle";

vi.mock("next-themes", () => ({ useTheme: vi.fn() }));

function renderToggle(resolvedTheme: string | undefined) {
  const setTheme = vi.fn();
  vi.mocked(useTheme).mockReturnValue({ resolvedTheme, setTheme, themes: [] });
  const result = renderUi(<ThemeToggle className="extra" />);
  const button = screen.getByRole("button", { name: "Switch between light and dark theme" });
  return { ...result, setTheme, button };
}

describe("ThemeToggle", () => {
  it.each([
    ["dark", "light"],
    ["light", "dark"],
    [undefined, "dark"],
  ])("switches from %s to %s", async (current, next) => {
    const { user, button, setTheme } = renderToggle(current);

    await user.click(button);

    expect(setTheme).toHaveBeenCalledWith(next);
  });

  it("accepts extra classes and keeps the icon out of the accessibility tree", () => {
    const { button } = renderToggle("light");

    expect(button).toHaveClass("extra");
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("gives each instance its own icon mask id", () => {
    vi.mocked(useTheme).mockReturnValue({ resolvedTheme: "light", setTheme: vi.fn(), themes: [] });
    renderUi(
      <>
        <ThemeToggle />
        <ThemeToggle />
      </>,
    );

    const ids = [...document.querySelectorAll("mask")].map((mask) => mask.id);
    expect(new Set(ids).size).toBe(2);
  });
});
