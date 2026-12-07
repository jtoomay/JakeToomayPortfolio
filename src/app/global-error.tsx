"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/report-error";
import "./globals.css";

/** Matches next-themes (storage key "theme"), since the root layout's ThemeProvider isn't mounted here. */
function applySavedTheme() {
  let theme: string | null = null;
  try {
    theme = window.localStorage.getItem("theme");
  } catch {
    // Storage blocked: fall back to the OS setting.
  }
  if (theme !== "light" && theme !== "dark") {
    theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.dataset.theme = theme;
}

/**
 * Last-resort error UI for failures in the root layout. It replaces the whole document,
 * so it brings its own <html>, <body> and styles and links home with a plain <a>.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    reportError(error, { boundary: "global", digest: error.digest });
  }, [error]);

  useEffect(applySavedTheme, []);

  return (
    <html lang="en">
      <body className="grid min-h-dvh place-items-center bg-bg px-4 py-12 font-sans text-text antialiased">
        <title>Something went wrong — Toomay Application Development</title>
        <main role="alert" className="w-full max-w-lg">
          <p className="font-mono text-sm tracking-wider text-accent uppercase">{"// Error · Signal lost"}</p>
          <h1 className="mt-4 text-4xl leading-tight font-black tracking-tight">Something went wrong.</h1>
          <p className="mt-4 text-lg leading-relaxed text-muted">
            The site hit an unexpected problem. Try again, or head back to the homepage.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => retry()}
              className="inline-flex h-12 items-center justify-center rounded-md bg-brand px-5 font-semibold text-brand-foreground hover:bg-brand-hover"
            >
              Try again
            </button>
            {/* A full page load: the client router may be what failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              className="inline-flex h-12 items-center justify-center rounded-md border border-border bg-surface px-5 font-semibold hover:border-accent hover:text-accent"
            >
              Back to home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
