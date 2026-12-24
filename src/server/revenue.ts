import "server-only";
import type { SubscriptionItem } from "@/generated/prisma/enums";
import { dayIn, type DateRange, recentMonths, shortDay, startOfDay } from "@/lib/date-range";
import { churnRate, lifetimeValueCents, percentDelta, pointDelta } from "@/lib/metrics";
import { db } from "./db";

/** Monthly recurring revenue and paying customers at each of the given moments. */
export function mrrAt(workspaceId: string, moments: Date[]) {
  // float8 holds whole cents exactly up to 9 quadrillion, and avoids BigInt in the browser.
  return db.$queryRaw<{ cents: number; paying: number }[]>`
    SELECT coalesce(sum(s."amountCents"), 0)::float8 AS cents, count(DISTINCT s."customerId")::int AS paying
    FROM unnest(${moments.map((m) => m.toISOString())}::timestamptz[]) WITH ORDINALITY AS t(moment, n)
    LEFT JOIN "Subscription" s ON s."workspaceId" = ${workspaceId}
      AND s."startedAt" <= t.moment AND (s."endedAt" IS NULL OR s."endedAt" > t.moment)
    GROUP BY t.n ORDER BY t.n`;
}

/** People paying at `start` who pay nothing at `end`. Changing plan is not leaving. */
async function lostCustomers(workspaceId: string, start: Date, end: Date): Promise<number> {
  const [row] = await db.$queryRaw<{ lost: number }[]>`
    SELECT count(DISTINCT s."customerId")::int AS lost
    FROM "Subscription" s
    WHERE s."workspaceId" = ${workspaceId}
      AND s."startedAt" <= ${start} AND (s."endedAt" IS NULL OR s."endedAt" > ${start})
      AND NOT EXISTS (
        SELECT 1 FROM "Subscription" later
        WHERE later."customerId" = s."customerId"
          AND later."startedAt" <= ${end} AND (later."endedAt" IS NULL OR later."endedAt" > ${end})
      )`;
  return row.lost;
}

export async function getRevenue(workspaceId: string, timezone: string, range: DateRange, now: Date) {
  const { start, prevStart, days } = range;
  const end = range.end < now ? range.end : now;
  // MRR at the start of each following month, so "Jul" means "at the end of July"; this month is "now".
  const months = recentMonths(dayIn(timezone, now), 12);
  const monthEnds = [...months.slice(1).map((month) => startOfDay(timezone, month)), now];

  const [points, history, lost, lostBefore, items, failedPayments, transactions] = await Promise.all([
    mrrAt(workspaceId, [prevStart, start, end]),
    mrrAt(workspaceId, monthEnds),
    lostCustomers(workspaceId, start, end),
    lostCustomers(workspaceId, prevStart, start),
    db.subscription.groupBy({
      by: ["item"], _sum: { amountCents: true },
      where: { workspaceId, startedAt: { lte: end }, OR: [{ endedAt: null }, { endedAt: { gt: end } }] },
    }),
    db.transaction.count({ where: { workspaceId, status: "FAILED", createdAt: { gte: start, lt: end } } }),
    db.transaction.findMany({
      where: { workspaceId, createdAt: { gte: start, lt: end } }, orderBy: [{ createdAt: "desc" }, { id: "asc" }], take: 8,
      select: { id: true, item: true, amountCents: true, status: true, createdAt: true, customer: { select: { id: true, name: true } } },
    }),
  ]);

  const [before, previous, current] = points;
  const churn = churnRate(lost, previous.paying);
  const churnBefore = churnRate(lostBefore, before.paying);
  const arpu = (point: { cents: number; paying: number }) => (point.paying === 0 ? 0 : point.cents / point.paying);
  const ltv = lifetimeValueCents(arpu(current), churn, days);
  const ltvBefore = lifetimeValueCents(arpu(previous), churnBefore, days);
  const order: SubscriptionItem[] = ["ENTERPRISE", "PRO", "ADDON"];

  return {
    mrr: { cents: current.cents, delta: percentDelta(current.cents, previous.cents) },
    churn: { percent: churn, delta: before.paying === 0 ? null : pointDelta(churn, churnBefore) },
    ltv: { cents: ltv, delta: ltv === null || ltvBefore === null ? null : percentDelta(ltv, ltvBefore) },
    history: history.map((point, i) => ({ label: shortDay(months[i]).slice(0, 3), value: point.cents })),
    byItem: order.map((item) => ({ item, cents: items.find((i) => i.item === item)?._sum.amountCents ?? 0 })),
    payingCustomers: current.paying,
    arpuCents: arpu(current),
    failedPayments,
    transactions,
  };
}
