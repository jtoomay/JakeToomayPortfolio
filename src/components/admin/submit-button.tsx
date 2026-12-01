"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { buttonClass, type ButtonVariant } from "./styles";

type SubmitButtonProps = {
  children: ReactNode;
  /** Pass when the form is dispatched manually; otherwise the parent form's status is used. */
  pending?: boolean;
  disabled?: boolean;
  variant?: ButtonVariant;
  /** Accessible name for icon-only buttons. */
  label?: string;
  className?: string;
};

export function SubmitButton({
  children,
  pending,
  disabled = false,
  variant = "primary",
  label,
  className = "",
}: SubmitButtonProps) {
  const status = useFormStatus();
  const busy = pending ?? status.pending;

  return (
    <button
      type="submit"
      disabled={busy || disabled}
      aria-busy={busy}
      aria-label={label}
      title={label}
      className={`${buttonClass(variant)} ${className}`}
    >
      {children}
    </button>
  );
}
