import "server-only";
import { dayIn, startOfDay } from "@/lib/date-range";
import { WORKSPACE_PLANS } from "@/lib/plans";
import { db } from "./db";

/** Usage is counted for real. The plan, card and invoices are demo data: nothing is ever charged. */
export async function getBilling(workspaceId: string, timezone: string, now: Date) {
  const monthStart = startOfDay(timezone, `${dayIn(timezone, now).slice(0, 7)}-01`);
  const [{ plan }, members, events, invoices] = await Promise.all([
    db.workspace.findUniqueOrThrow({ where: { id: workspaceId }, select: { plan: true } }),
    db.membership.count({ where: { workspaceId } }),
    db.pageView.count({ where: { workspaceId, viewedAt: { gte: monthStart } } }),
    db.invoice.findMany({
      where: { workspaceId }, orderBy: { issuedAt: "desc" }, take: 12,
      select: { id: true, number: true, issuedAt: true, amountCents: true, status: true },
    }),
  ]);
  return { plan, limits: WORKSPACE_PLANS[plan], members, events, invoices };
}
