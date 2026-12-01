// Shared class strings so every admin control has the same 44px tap target and focus ring.

const buttonBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50";

const buttonVariants = {
  primary: "px-4 bg-brand text-brand-foreground hover:bg-brand-hover",
  secondary: "px-4 border border-border bg-surface text-text hover:bg-surface-2",
  danger: "px-4 border border-accent/60 text-accent hover:bg-brand hover:text-brand-foreground",
  dangerSolid: "px-4 bg-brand text-brand-foreground hover:bg-brand-hover",
  icon: "min-w-11 border border-border bg-surface text-text hover:bg-surface-2",
};

export type ButtonVariant = keyof typeof buttonVariants;

export function buttonClass(variant: ButtonVariant = "primary") {
  return `${buttonBase} ${buttonVariants[variant]}`;
}

// text-base on inputs stops iOS Safari from zooming in on focus.
export const inputClass =
  "block w-full min-h-11 rounded-md border border-border bg-surface px-3 py-2 text-base text-text placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 aria-invalid:border-accent";

export const labelClass = "font-mono text-xs uppercase tracking-wider text-muted";

export const cardClass = "rounded-lg border border-border bg-surface p-4 sm:p-5";
