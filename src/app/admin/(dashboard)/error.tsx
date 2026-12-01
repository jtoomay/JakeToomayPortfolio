"use client";

import { useEffect } from "react";
import { buttonClass } from "@/components/admin/styles";
import { reportError } from "@/lib/report-error";

export default function AdminError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    reportError(error, { boundary: "admin dashboard", digest: error.digest });
  }, [error]);

  return (
    <div role="alert" className="rounded-lg border border-accent/50 bg-surface p-6">
      <p className="font-mono text-xs uppercase tracking-wider text-accent">Error</p>
      <h1 className="mt-2 font-display text-xl font-black">Something went wrong</h1>
      <p className="mt-2 text-muted">
        The change may not have been saved. Try again, and if it keeps failing check that Supabase is running.
      </p>
      <button type="button" onClick={retry} className={`${buttonClass("secondary")} mt-4`}>
        Try again
      </button>
    </div>
  );
}
