import type { ReactNode } from "react";

const tones = {
  accent: "border-accent/50 text-accent",
  arcade: "border-arcade/50 text-arcade",
  muted: "border-border text-muted",
};

/** Small mono status label (New, Published, Draft, Featured…). */
export function Tag({ tone = "muted", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[0.6875rem] uppercase tracking-wider ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
