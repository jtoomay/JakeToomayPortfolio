import type { FormState } from "@/lib/types";

/** Form-level success or error banner, announced to screen readers. */
export function FormMessage({ state }: { state: FormState }) {
  if (state.status === "idle" || !state.message) return null;

  const isError = state.status === "error";
  return (
    <p
      role={isError ? "alert" : "status"}
      className={`rounded-md border px-3 py-2 text-sm ${
        isError ? "border-accent/50 bg-brand/10 text-accent" : "border-border bg-surface-2 text-text"
      }`}
    >
      {state.message}
    </p>
  );
}
