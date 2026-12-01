"use client";

import { startTransition, useEffect } from "react";
import { markSubmissionRead } from "@/actions/submissions";

/**
 * Marks a new submission read once it has actually been shown. Done from the
 * client (not during render) so the action's refresh updates the inbox badge.
 */
export function MarkAsRead({ id }: { id: string }) {
  useEffect(() => {
    startTransition(() => markSubmissionRead(id));
  }, [id]);

  return null;
}
