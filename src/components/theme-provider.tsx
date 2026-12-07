"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { ThemeColorSync } from "@/components/theme-color-sync";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="data-theme" defaultTheme="dark" enableSystem={false}>
      <ThemeColorSync />
      {children}
    </NextThemesProvider>
  );
}
