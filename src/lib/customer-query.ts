import { z } from "zod";

export const SORT_KEYS = ["name", "email", "plan", "signup", "status"] as const;
export type SortKey = (typeof SORT_KEYS)[number];

/** The users table lives in the URL, so it is untrusted: every bad value falls back to a default. */
export const customerQuerySchema = z.object({
  q: z.string().trim().max(100).catch(""),
  plan: z.enum(["all", "FREE", "PRO", "ENTERPRISE"]).catch("all"),
  status: z.enum(["all", "ACTIVE", "TRIALING", "INVITED", "SUSPENDED"]).catch("all"),
  sort: z.enum(SORT_KEYS).catch("signup"),
  dir: z.enum(["asc", "desc"]).catch("desc"),
  page: z.coerce.number().int().min(1).max(1_000_000).catch(1),
});
export type CustomerQuery = z.infer<typeof customerQuerySchema>;

export const DEFAULT_CUSTOMER_QUERY: CustomerQuery = customerQuerySchema.parse({});

/** Only what differs from the defaults goes in the URL, to keep links short. */
export function customerQueryString(query: CustomerQuery): string {
  const entries = Object.entries(query)
    .filter(([key, value]) => value !== DEFAULT_CUSTOMER_QUERY[key as keyof CustomerQuery])
    .map(([key, value]) => [key, String(value)]);
  return entries.length ? `?${new URLSearchParams(entries)}` : "";
}

/** Clicking the active column flips it; a new column starts in its most useful direction. */
export function nextSort(current: Pick<CustomerQuery, "sort" | "dir">, key: SortKey): Pick<CustomerQuery, "sort" | "dir"> {
  if (current.sort === key) return { sort: key, dir: current.dir === "asc" ? "desc" : "asc" };
  return { sort: key, dir: key === "signup" || key === "status" ? "desc" : "asc" };
}

/** Page buttons with gaps: 1 … 4 5 6 … 12 */
export function pageTokens(page: number, pages: number): (number | "gap")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const tokens: (number | "gap")[] = [1];
  if (page > 3) tokens.push("gap");
  for (let p = Math.max(2, page - 1); p <= Math.min(pages - 1, page + 1); p++) tokens.push(p);
  if (page < pages - 2) tokens.push("gap");
  tokens.push(pages);
  return tokens;
}
