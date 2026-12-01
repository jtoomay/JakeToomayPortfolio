import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Admin = { id: string; email: string };

/**
 * The signed-in admin, or null for visitors and non-admin accounts.
 * Memoized per request so layouts, pages and actions share one lookup.
 */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) return null;

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) return null;

  return { id: data.claims.sub, email: data.claims.email ?? "" };
});

/** The real gate for every admin page and action. Redirects anyone else to login. */
export const requireAdmin = cache(async (): Promise<Admin> => {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
});
