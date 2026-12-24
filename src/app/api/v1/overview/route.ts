import { rangeParams, resolveRange } from "@/lib/date-range";
import { getOverview } from "@/server/analytics";
import { workspaceForKey } from "@/server/api-keys";

/** What an API key is for: the overview numbers as JSON. GET /api/v1/overview?range=7d */
export async function GET(request: Request) {
  const key = request.headers.get("authorization")?.match(/^Bearer (cad_live_[a-f0-9]{48})$/)?.[1];
  const workspace = key ? await workspaceForKey(key) : null;
  if (!workspace) return Response.json({ error: "Missing or unknown API key." }, { status: 401 });

  const now = new Date();
  const params = rangeParams(Object.fromEntries(new URL(request.url).searchParams));
  const range = resolveRange(params, workspace.timezone, now);
  const overview = await getOverview({ workspaceId: workspace.id, timezone: workspace.timezone }, range, now);
  return Response.json({ from: range.from, to: range.to, ...overview }, { headers: { "Cache-Control": "no-store" } });
}
