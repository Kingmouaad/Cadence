import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type { Device } from "@/generated/prisma/enums";
import { addDays, dayIn, type DateRange, fillDays, shortDay, spreadInstants, startOfDay } from "@/lib/date-range";
import { countDelta, type Delta, percentDelta, percentOf } from "@/lib/metrics";
import { db } from "./db";
import { mrrAt } from "./revenue";

// All counting happens in Postgres. These functions only shape the results.
// Values inside ${} are sent as bound parameters by Prisma, never pasted into the SQL text.

/** What every analytics query needs to know about the tenant, and nothing more. */
export type Scope = { workspaceId: string; timezone: string };

type DayRow = { day: string; value: number };

const localDay = (column: Prisma.Sql, timezone: string) =>
  Prisma.sql`to_char(${column} AT TIME ZONE ${timezone}, 'YYYY-MM-DD')`;

const SPARK_POINTS = 13;
const PREVIOUS = "vs previous period";

function signupsPerDay({ workspaceId, timezone }: Scope, start: Date, end: Date) {
  return db.$queryRaw<DayRow[]>`
    SELECT ${localDay(Prisma.sql`"signedUpAt"`, timezone)} AS day, count(*)::int AS value
    FROM "Customer"
    WHERE "workspaceId" = ${workspaceId} AND "signedUpAt" >= ${start} AND "signedUpAt" < ${end}
    GROUP BY 1`;
}

const countCustomers = ({ workspaceId }: Scope, start: Date | undefined, end: Date) =>
  db.customer.count({ where: { workspaceId, signedUpAt: { gte: start, lt: end } } });

async function activeCustomers({ workspaceId }: Scope, { prevStart, start, end }: DateRange) {
  const [row] = await db.$queryRaw<{ current: number; previous: number }[]>`
    SELECT count(DISTINCT "customerId") FILTER (WHERE "startedAt" >= ${start})::int AS current,
           count(DISTINCT "customerId") FILTER (WHERE "startedAt" < ${start})::int AS previous
    FROM "Visit"
    WHERE "workspaceId" = ${workspaceId} AND "startedAt" >= ${prevStart} AND "startedAt" < ${end}`;
  return row;
}

function activePerDay({ workspaceId, timezone }: Scope, start: Date, end: Date) {
  return db.$queryRaw<DayRow[]>`
    SELECT ${localDay(Prisma.sql`"startedAt"`, timezone)} AS day, count(DISTINCT "customerId")::int AS value
    FROM "Visit"
    WHERE "workspaceId" = ${workspaceId} AND "startedAt" >= ${start} AND "startedAt" < ${end}
    GROUP BY 1`;
}

function topPages({ workspaceId }: Scope, { start, end }: DateRange) {
  return db.$queryRaw<{ path: string; visitors: number }[]>`
    SELECT p.path, count(DISTINCT v."visitorId")::int AS visitors
    FROM "PageView" p JOIN "Visit" v ON v.id = p."visitId"
    WHERE p."workspaceId" = ${workspaceId} AND p."viewedAt" >= ${start} AND p."viewedAt" < ${end}
    GROUP BY p.path ORDER BY visitors DESC, p.path LIMIT 6`;
}

export type Kpi = { label: string; value: number; money: boolean; delta: Delta; hint: string; trend: number[] };

export async function getOverview(scope: Scope, range: DateRange, now: Date) {
  const { workspaceId, timezone } = scope;
  const { start, end, prevStart, from, to, days } = range;
  const today = dayIn(timezone, now);
  const yesterdayStart = startOfDay(timezone, addDays(today, -1));
  const todayStart = startOfDay(timezone, today);
  const tomorrow = startOfDay(timezone, addDays(today, 1));
  const lastDays = (day: string) => addDays(day, 1 - SPARK_POINTS);

  // Today is not over, so it is compared with yesterday up to the same hour.
  const thisTimeYesterday = new Date(now.getTime() - 86_400_000);

  const [signups, before, previousSignups, mrr, active, activeDaily, todayCount, yesterdayCount, recentSignups, pages] =
    await Promise.all([
      signupsPerDay(scope, start, end),
      countCustomers(scope, undefined, start),
      countCustomers(scope, prevStart, start),
      mrrAt(workspaceId, spreadInstants(start, end < now ? end : now, SPARK_POINTS)),
      activeCustomers(scope, range),
      activePerDay(scope, startOfDay(timezone, lastDays(to)), end),
      countCustomers(scope, todayStart, tomorrow),
      countCustomers(scope, yesterdayStart, thisTimeYesterday),
      signupsPerDay(scope, startOfDay(timezone, lastDays(today)), tomorrow),
      topPages(scope, range),
    ]);

  const series = fillDays(from, days, signups);
  const signupTotal = series.reduce((sum, d) => sum + d.value, 0);
  const totals = series.reduce<number[]>((list, d) => [...list, (list.at(-1) ?? before) + d.value], [before]);
  const mrrValues = mrr.map((point) => point.cents);
  const latestMrr = mrrValues[mrrValues.length - 1];

  // The unfinished day would always look like a sudden drop.
  const activeTrend = fillDays(lastDays(to), SPARK_POINTS, activeDaily).filter((d) => d.day < today).map((d) => d.value);

  const kpis: Kpi[] = [
    { label: "Total users", value: before + signupTotal, money: false, delta: percentDelta(before + signupTotal, before), hint: PREVIOUS, trend: totals },
    { label: "MRR", value: latestMrr, money: true, delta: percentDelta(latestMrr, mrrValues[0]), hint: PREVIOUS, trend: mrrValues },
    { label: "New signups today", value: todayCount, money: false, delta: countDelta(todayCount, yesterdayCount), hint: "vs this time yesterday", trend: fillDays(lastDays(today), SPARK_POINTS, recentSignups).map((d) => d.value) },
    { label: "Active users", value: active.current, money: false, delta: percentDelta(active.current, active.previous), hint: PREVIOUS, trend: activeTrend },
  ];
  return { kpis, signups: { series, total: signupTotal, previous: previousSignups, delta: percentDelta(signupTotal, previousSignups) }, topPages: pages };
}

// ───────────── Analytics screen ─────────────

async function sessions({ workspaceId, timezone }: Scope, { start, end, prevStart, from, days }: DateRange) {
  const inPeriod = (gte: Date, lt: Date) => db.visit.count({ where: { workspaceId, startedAt: { gte, lt } } });
  const [rows, previous] = await Promise.all([
    db.$queryRaw<DayRow[]>`
      SELECT ${localDay(Prisma.sql`"startedAt"`, timezone)} AS day, count(*)::int AS value
      FROM "Visit"
      WHERE "workspaceId" = ${workspaceId} AND "startedAt" >= ${start} AND "startedAt" < ${end}
      GROUP BY 1`,
    inPeriod(prevStart, start),
  ]);
  const series = fillDays(from, days, rows);
  const total = series.reduce((sum, d) => sum + d.value, 0);
  return { series, total, delta: percentDelta(total, previous) };
}

/** Everyone who visited in the period, then how many of those same people reached each later step. */
async function funnel({ workspaceId }: Scope, { start, end }: DateRange) {
  const [row] = await db.$queryRaw<{ visited: number; signedUp: number; activated: number; subscribed: number; retained: number }[]>`
    WITH people AS (
      SELECT "visitorId", max("customerId") AS customer, max("startedAt") AS last_seen
      FROM "Visit"
      WHERE "workspaceId" = ${workspaceId} AND "startedAt" >= ${start} AND "startedAt" < ${end}
      GROUP BY "visitorId"
    ), steps AS (
      SELECT c.id IS NOT NULL AS signed_up,
             c."activatedAt" IS NOT NULL AS activated,
             c."activatedAt" IS NOT NULL AND EXISTS (
               SELECT 1 FROM "Subscription" s WHERE s."customerId" = c.id AND s."startedAt" < ${end}
             ) AS subscribed,
             p.last_seen >= c."signedUpAt" + interval '30 days' AS stayed
      FROM people p LEFT JOIN "Customer" c ON c.id = p.customer
    )
    SELECT count(*)::int AS visited,
           count(*) FILTER (WHERE signed_up)::int AS "signedUp",
           count(*) FILTER (WHERE activated)::int AS activated,
           count(*) FILTER (WHERE subscribed)::int AS subscribed,
           count(*) FILTER (WHERE subscribed AND stayed)::int AS retained
    FROM steps`;
  return [
    { label: "Visited site", value: row.visited },
    { label: "Signed up", value: row.signedUp },
    { label: "Activated", value: row.activated },
    { label: "Subscribed", value: row.subscribed },
    { label: "Retained 30d", value: row.retained },
  ];
}

const COHORT_WEEKS = 6;

/**
 * Six signup weeks: of the people who joined, what share came back in each later week?
 * The newest cohort ends a week ago, so every percentage covers a full week for everyone in it.
 */
async function cohorts({ workspaceId, timezone }: Scope, { to }: DateRange) {
  const first = addDays(to, 1 - (COHORT_WEEKS + 1) * 7);
  const start = startOfDay(timezone, first);
  const joinedBefore = startOfDay(timezone, addDays(first, COHORT_WEEKS * 7));
  const end = startOfDay(timezone, addDays(to, 1));
  const rows = await db.$queryRaw<{ cohort: number; size: number; week: number; active: number }[]>`
    WITH members AS (
      SELECT id, "signedUpAt", floor(extract(epoch FROM "signedUpAt" - ${start}::timestamptz) / 604800)::int AS cohort
      FROM "Customer"
      WHERE "workspaceId" = ${workspaceId} AND "signedUpAt" >= ${start} AND "signedUpAt" < ${joinedBefore}
    ), sizes AS (
      SELECT cohort, count(*)::int AS size FROM members GROUP BY cohort
    )
    SELECT m.cohort, s.size,
           floor(extract(epoch FROM v."startedAt" - m."signedUpAt") / 604800)::int AS week,
           count(DISTINCT m.id)::int AS active
    FROM members m
    JOIN sizes s ON s.cohort = m.cohort
    JOIN "Visit" v ON v."customerId" = m.id AND v."startedAt" >= m."signedUpAt" AND v."startedAt" < ${end}
    GROUP BY 1, 2, 3`;
  return Array.from({ length: COHORT_WEEKS }, (_, cohort) => {
    const own = rows.filter((row) => row.cohort === cohort);
    const size = own[0]?.size ?? 0;
    // Newer cohorts have lived through fewer weeks, so their rows are shorter.
    const cells = Array.from({ length: COHORT_WEEKS - cohort }, (_, week) =>
      percentOf(own.find((row) => row.week === week)?.active ?? 0, size));
    return { label: shortDay(addDays(first, cohort * 7)), size, cells };
  });
}

export async function getTraffic(scope: Scope, range: DateRange) {
  const where = { workspaceId: scope.workspaceId, startedAt: { gte: range.start, lt: range.end } };
  const top = { _count: { id: true }, where, orderBy: { _count: { id: "desc" } } } as const;
  const [sessionData, funnelSteps, cohortRows, devices, browsers, countries] = await Promise.all([
    sessions(scope, range),
    funnel(scope, range),
    cohorts(scope, range),
    db.visit.groupBy({ by: ["device"], ...top }),
    db.visit.groupBy({ by: ["browser"], ...top, take: 4 }),
    db.visit.groupBy({ by: ["country"], ...top, take: 7 }),
  ]);
  const order: Device[] = ["DESKTOP", "MOBILE", "TABLET"];
  return {
    sessions: sessionData,
    funnel: funnelSteps,
    cohorts: cohortRows,
    devices: order.map((device) => ({ device, value: devices.find((d) => d.device === device)?._count.id ?? 0 })),
    browsers: browsers.map((b) => ({ label: b.browser, value: b._count.id })),
    countries: countries.map((c) => ({ label: c.country, value: c._count.id })),
  };
}

// ───────────── Pages screen ─────────────

const TREND_BUCKETS = 12;

export async function getPages({ workspaceId }: Scope, { start, end }: DateRange) {
  const inRange = Prisma.sql`p."workspaceId" = ${workspaceId} AND p."viewedAt" >= ${start} AND p."viewedAt" < ${end}`;
  const [pages, buckets] = await Promise.all([
    db.$queryRaw<{ path: string; views: number; visitors: number; averageSec: number; bounce: number }[]>`
      SELECT p.path, count(*)::int AS views, count(DISTINCT v."visitorId")::int AS visitors,
             avg(p."durationSec")::float8 AS "averageSec",
             round(100.0 * count(*) FILTER (WHERE v."pageCount" = 1) / count(*))::int AS bounce
      FROM "PageView" p JOIN "Visit" v ON v.id = p."visitId"
      WHERE ${inRange}
      GROUP BY p.path ORDER BY views DESC, p.path LIMIT 50`,
    db.$queryRaw<{ path: string; bucket: number; views: number }[]>`
      SELECT p.path, count(*)::int AS views,
             width_bucket(extract(epoch FROM p."viewedAt")::float8, extract(epoch FROM ${start}::timestamptz)::float8,
                          extract(epoch FROM ${end}::timestamptz)::float8, ${TREND_BUCKETS}::int) - 1 AS bucket
      FROM "PageView" p WHERE ${inRange} GROUP BY 1, 3`,
  ]);
  return pages.map((page) => {
    const trend = Array<number>(TREND_BUCKETS).fill(0);
    for (const b of buckets) if (b.path === page.path) trend[b.bucket] = b.views;
    return { ...page, trend };
  });
}

/** Used by the empty state: is there anything to show at all? */
export async function hasAnalyticsData(workspaceId: string): Promise<boolean> {
  return (await db.customer.findFirst({ where: { workspaceId }, select: { id: true } })) !== null;
}

