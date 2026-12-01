import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth";

/** Gate for admin pages that render no data of their own (forms, settings). */
export async function AdminOnly({ children }: { children: ReactNode }) {
  await requireAdmin();
  return children;
}
