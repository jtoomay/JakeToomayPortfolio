"use client";

import { useId, useState } from "react";
import { m } from "motion/react";
import { ChevronDownIcon } from "@/components/ui/icons";

const ease = [0.2, 0.7, 0.2, 1] as const;

/** One accordion row. Answers stay in the HTML (collapsed + inert) so they're still indexable. */
export function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const buttonId = `${id}-button`;
  const panelId = `${id}-panel`;

  return (
    <div className="border-b border-border">
      <h3>
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="group flex min-h-16 w-full items-center justify-between gap-6 py-5 text-left font-display text-lg font-extrabold tracking-tight transition-colors hover:text-accent"
        >
          {question}
          <m.span
            aria-hidden="true"
            animate={{ rotate: open ? 180 : 0 }}
            transition={{ duration: 0.3, ease }}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-border text-muted group-hover:border-accent group-hover:text-accent"
          >
            <ChevronDownIcon className="size-5" />
          </m.span>
        </button>
      </h3>
      <m.div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        inert={!open}
        initial={false}
        animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
        transition={{ duration: 0.35, ease }}
        className="overflow-hidden"
      >
        <p className="pr-4 pb-6 leading-relaxed text-muted sm:pr-16">{answer}</p>
      </m.div>
    </div>
  );
}
