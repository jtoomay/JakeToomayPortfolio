"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";

/** Browser-chrome colors per theme; must match `--bg` in globals.css. */
export const THEME_COLORS = {
  dark: "#0b0709",
  light: "#fbf7f5",
} as const;

/**
 * Keeps <meta name="theme-color"> in step with the theme the visitor picked (not the OS
 * setting), so mobile browser bars (iOS Safari, Android Chrome) blend into the page.
 */
export function ThemeColorSync() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const color = resolvedTheme === "light" ? THEME_COLORS.light : THEME_COLORS.dark;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = color;
  }, [resolvedTheme]);

  return null;
}
