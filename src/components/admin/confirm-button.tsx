"use client";

import { useState, useTransition } from "react";
import { buttonClass } from "./styles";

type ConfirmButtonProps = {
  action: () => Promise<void>;
  label: string;
  prompt?: string;
  confirmLabel?: string;
};

/** Two-step destructive button: the first tap arms it, the second runs the action. */
export function ConfirmButton({
  action,
  label,
  prompt = "This can't be undone.",
  confirmLabel = "Yes, delete",
}: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (!armed) {
    return (
      <button type="button" className={buttonClass("danger")} onClick={() => setArmed(true)}>
        {label}
      </button>
    );
  }

  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="w-full text-sm text-muted sm:w-auto">{prompt}</span>
      <button
        type="button"
        autoFocus
        disabled={isPending}
        aria-busy={isPending}
        className={buttonClass("dangerSolid")}
        onClick={() => startTransition(action)}
      >
        {isPending ? "Working…" : confirmLabel}
      </button>
      <button
        type="button"
        disabled={isPending}
        className={buttonClass("secondary")}
        onClick={() => setArmed(false)}
      >
        Cancel
      </button>
    </div>
  );
}
