import { render } from "@testing-library/react";
import { useTheme } from "next-themes";
import { afterEach, describe, expect, it, vi } from "vitest";
import { THEME_COLORS, ThemeColorSync } from "./theme-color-sync";

vi.mock("next-themes", () => ({ useTheme: vi.fn() }));

function mockTheme(resolvedTheme: string | undefined) {
  vi.mocked(useTheme).mockReturnValue({ resolvedTheme, setTheme: vi.fn(), themes: [] });
}

const themeColor = () => document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content;

afterEach(() => {
  document.head.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.remove());
});

describe("ThemeColorSync", () => {
  it.each([
    ["dark", THEME_COLORS.dark],
    ["light", THEME_COLORS.light],
    [undefined, THEME_COLORS.dark],
  ])("sets theme-color for the %s theme", (theme, color) => {
    mockTheme(theme);
    render(<ThemeColorSync />);

    expect(themeColor()).toBe(color);
  });

  it("updates the existing meta tag when the theme changes", () => {
    const existing = document.createElement("meta");
    existing.name = "theme-color";
    existing.content = THEME_COLORS.dark;
    document.head.appendChild(existing);

    mockTheme("dark");
    const { rerender } = render(<ThemeColorSync />);
    mockTheme("light");
    rerender(<ThemeColorSync />);

    expect(document.querySelectorAll('meta[name="theme-color"]')).toHaveLength(1);
    expect(existing.content).toBe(THEME_COLORS.light);
  });
});
