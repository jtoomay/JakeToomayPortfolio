import type { Metadata, Viewport } from "next";
import { Archivo, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import { THEME_COLORS } from "@/components/theme-color-sync";
import { ThemeProvider } from "@/components/theme-provider";
import { site } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

const defaultTitle = `${site.name} — ${site.tagline}`;

export const viewport: Viewport = {
  // Dark is the default theme; ThemeColorSync updates this when the visitor switches.
  themeColor: THEME_COLORS.dark,
};

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: defaultTitle,
    template: `%s — ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    title: defaultTitle,
    description: site.description,
    url: site.url,
    siteName: site.name,
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: defaultTitle,
    description: site.description,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${archivo.variable} ${instrumentSans.variable} ${jetbrainsMono.variable} scroll-smooth`}
    >
      <body className="flex min-h-dvh flex-col bg-bg font-sans text-text antialiased">
        <a
          href="#content"
          className="fixed top-3 left-3 z-[100] -translate-y-24 rounded-md bg-brand px-4 py-3 text-sm font-semibold text-brand-foreground transition-transform focus:translate-y-0"
        >
          Skip to content
        </a>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
