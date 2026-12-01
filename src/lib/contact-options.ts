/**
 * Options for the contact form. Shared by the form UI, the zod schema,
 * and the admin inbox so labels stay consistent everywhere.
 */

export const PROJECT_TYPES = [
  { value: "website", label: "Business website" },
  { value: "web-app", label: "Web app" },
  { value: "mobile-app", label: "iOS / Android app" },
  { value: "shopify", label: "Shopify store" },
  { value: "scheduling", label: "Scheduling & booking" },
  { value: "ordering", label: "Mobile ordering" },
  { value: "desktop", label: "Desktop software" },
  { value: "other", label: "Something else" },
] as const;

export const BUDGET_RANGES = [
  { value: "under-3k", label: "Under $3k" },
  { value: "3k-10k", label: "$3k – $10k" },
  { value: "10k-25k", label: "$10k – $25k" },
  { value: "25k-plus", label: "$25k+" },
  { value: "unsure", label: "Not sure yet" },
] as const;

export type ProjectType = (typeof PROJECT_TYPES)[number]["value"];
export type BudgetRange = (typeof BUDGET_RANGES)[number]["value"];

export function labelFor(
  options: readonly { value: string; label: string }[],
  value: string | null,
) {
  return options.find((option) => option.value === value)?.label ?? value ?? "—";
}
