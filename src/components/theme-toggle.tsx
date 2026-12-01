"use client";

import { useId } from "react";
import { useTheme } from "next-themes";

/**
 * Sun/moon toggle. The icon state is driven purely by CSS on [data-theme],
 * so the server and client render identical markup (no hydration flash).
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const maskId = useId();

  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      aria-label="Switch between light and dark theme"
      className={`inline-flex size-11 items-center justify-center rounded-md text-text transition-colors hover:bg-surface-2 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="theme-icon size-5" aria-hidden="true">
        <mask id={maskId}>
          <rect width="24" height="24" fill="#fff" />
          <circle className="moon-bite" cx="18" cy="7" r="6" fill="#000" />
        </mask>
        <circle className="sun-core" cx="12" cy="12" r="5" fill="currentColor" mask={`url(#${maskId})`} />
        <g className="sun-rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M4.6 19.4 6 18M18 6l1.4-1.4" />
        </g>
      </svg>
    </button>
  );
}
