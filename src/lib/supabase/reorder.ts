import "server-only";
import type { createClient } from "./server";

type Client = Awaited<ReturnType<typeof createClient>>;
export type Direction = "up" | "down";

/**
 * Moves one row up or down within a sort_order-ranked table. Rewrites
 * sort_order as 0..n-1 so gaps or ties from earlier edits never stick.
 */
export async function moveRow(
  supabase: Client,
  table: "projects" | "testimonials",
  id: string,
  direction: Direction,
) {
  const { data, error } = await supabase
    .from(table)
    .select("id, sort_order")
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error(`Failed to load ${table}: ${error.message}`);

  const ids = data.map((row) => row.id);
  const from = ids.indexOf(id);
  const to = direction === "up" ? from - 1 : from + 1;
  if (from === -1 || to < 0 || to >= ids.length) return;

  [ids[from], ids[to]] = [ids[to], ids[from]];

  const currentOrder = new Map(data.map((row) => [row.id, row.sort_order]));
  const changed = ids
    .map((rowId, index) => ({ rowId, index }))
    .filter(({ rowId, index }) => currentOrder.get(rowId) !== index);

  const results = await Promise.all(
    changed.map(({ rowId, index }) =>
      supabase.from(table).update({ sort_order: index }).eq("id", rowId),
    ),
  );
  const failed = results.find((result) => result.error);
  if (failed?.error) throw new Error(`Failed to reorder ${table}: ${failed.error.message}`);
}

/** sort_order for a new row so it lands at the end of the list. */
export async function nextSortOrder(supabase: Client, table: "projects" | "testimonials") {
  const { data } = await supabase
    .from(table)
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data?.sort_order ?? -1) + 1;
}
