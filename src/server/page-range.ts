import "server-only";
import { dayIn, rangeParams, resolveRange } from "@/lib/date-range";
import { requireWorkspace } from "./context";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** What every dashboard screen starts with: who is asking, for which dates, and what time it is. */
export async function pageRange(searchParams: SearchParams) {
  const [{ workspaceId, timezone }, params] = await Promise.all([requireWorkspace(), searchParams]);
  const now = new Date();
  return { scope: { workspaceId, timezone }, range: resolveRange(rangeParams(params), timezone, now), now, today: dayIn(timezone, now) };
}
