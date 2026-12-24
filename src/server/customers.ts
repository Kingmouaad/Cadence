import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CustomerStatus, Plan } from "@/generated/prisma/enums";
import type { CustomerQuery } from "@/lib/customer-query";
import { PLAN_LABELS } from "@/lib/labels";
import { PLAN_PRICE_CENTS } from "@/lib/plans";
import { db } from "./db";
import { isUniqueViolation, UserError } from "./errors";

export const PAGE_SIZE = 8;

const ROW = { id: true, name: true, email: true, plan: true, status: true, signedUpAt: true } as const;
export type CustomerRow = Prisma.CustomerGetPayload<{ select: typeof ROW }>;

type Filters = Pick<CustomerQuery, "q" | "plan" | "status">;
type Sorting = Pick<CustomerQuery, "sort" | "dir">;

function where(workspaceId: string, { q, plan, status }: Filters): Prisma.CustomerWhereInput {
  return {
    workspaceId,
    ...(plan !== "all" && { plan }),
    ...(status !== "all" && { status }),
    ...(q && { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] }),
  };
}

function orderBy({ sort, dir }: Sorting): Prisma.CustomerOrderByWithRelationInput[] {
  const column = sort === "signup" ? "signedUpAt" : sort;
  // The id breaks ties, so a row never appears on two pages.
  return [{ [column]: dir }, { id: "asc" }];
}

export async function listCustomers(workspaceId: string, query: CustomerQuery) {
  const filter = where(workspaceId, query);
  const total = await db.customer.count({ where: filter });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(query.page, pages);
  const rows = await db.customer.findMany({
    where: filter, orderBy: orderBy(query), select: ROW, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
  });
  return { rows, total, page, pages };
}

export function recentCustomers(workspaceId: string, before: Date) {
  return db.customer.findMany({
    where: { workspaceId, signedUpAt: { lt: before } }, orderBy: { signedUpAt: "desc" }, select: ROW, take: 5,
  });
}

/** Rows for a CSV file: the ticked ids if there are any, otherwise everything the filters match. */
export function customersForExport(workspaceId: string, query: Filters & Sorting, ids: string[]) {
  return db.customer.findMany({
    where: ids.length ? { workspaceId, id: { in: ids } } : where(workspaceId, query),
    orderBy: orderBy(query),
    select: ROW,
  });
}

/** null when the customer does not exist or belongs to another workspace: callers cannot tell which. */
export async function getCustomer(workspaceId: string, id: string) {
  const customer = await db.customer.findFirst({ where: { id, workspaceId }, select: ROW });
  if (!customer) return null;
  const [[stats], activities, subscription, payment] = await Promise.all([
    db.$queryRaw<{ sessions: number; pageViews: number; averageSec: number; daysActive: number }[]>`
      SELECT count(*)::int AS "sessions",
             coalesce(sum("pageCount"), 0)::int AS "pageViews",
             coalesce(avg("durationSec"), 0)::float8 AS "averageSec",
             count(DISTINCT "startedAt"::date)::int AS "daysActive"
      FROM "Visit" WHERE "workspaceId" = ${workspaceId} AND "customerId" = ${id}`,
    db.activity.findMany({
      where: { workspaceId, customerId: id }, orderBy: { createdAt: "desc" }, take: 6,
      select: { id: true, title: true, createdAt: true },
    }),
    db.subscription.findFirst({
      where: { workspaceId, customerId: id, endedAt: null, item: { not: "ADDON" } },
      select: { amountCents: true, startedAt: true },
    }),
    db.transaction.findFirst({
      where: { workspaceId, customerId: id }, orderBy: { createdAt: "desc" },
      select: { amountCents: true, status: true },
    }),
  ]);
  return { customer, stats, activities, subscription, payment };
}

type CustomerUpdate = { id: string; name: string; email: string; plan: Plan; status: CustomerStatus };

/**
 * Saves a customer. A plan change also closes the old subscription and opens a new one,
 * in the same transaction, so MRR can never disagree with the plan shown in the table.
 */
export async function updateCustomer(workspaceId: string, { id, plan, ...details }: CustomerUpdate): Promise<void> {
  try {
    await db.$transaction(async (tx) => {
      // Only the request that really changes the plan gets count = 1, so a double click is harmless.
      const changed = await tx.customer.updateMany({ where: { id, workspaceId, plan: { not: plan } }, data: { plan } });
      const saved = await tx.customer.updateMany({ where: { id, workspaceId }, data: details });
      if (saved.count === 0) throw new UserError("That user no longer exists.");
      if (changed.count === 0) return;

      const now = new Date();
      await tx.subscription.updateMany({
        where: { workspaceId, customerId: id, endedAt: null, ...(plan !== "FREE" && { item: { not: "ADDON" } }) },
        data: { endedAt: now },
      });
      if (plan !== "FREE") {
        await tx.subscription.create({
          data: { workspaceId, customerId: id, item: plan, amountCents: PLAN_PRICE_CENTS[plan], startedAt: now },
        });
      }
      await tx.activity.create({ data: { workspaceId, customerId: id, title: `Moved to the ${PLAN_LABELS[plan]} plan` } });
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new UserError("Another user already has that email.");
    throw error;
  }
}
