import { randomUUID } from "node:crypto";
import { generateSampleData } from "@/lib/sample-data";
import { db } from "./db";
import { UserError } from "./errors";

const BATCH = 2000;
/** Normally a few seconds, but a busy laptop has needed more than a minute for the 80,000 rows. */
const TIMEOUT_MS = 180_000;

/** Postgres accepts a limited number of parameters per statement, so big inserts go in batches. */
async function inBatches<T>(rows: T[], insert: (batch: T[]) => Promise<unknown>): Promise<void> {
  for (let i = 0; i < rows.length; i += BATCH) await insert(rows.slice(i, i + BATCH));
}

/** Fills an empty workspace with generated data. All or nothing: a failure leaves it empty. */
export async function loadSampleData(workspaceId: string, timezone: string, now: Date): Promise<void> {
  const data = generateSampleData(now, timezone);
  const scoped = <T extends object>(rows: T[]) => rows.map((row) => ({ ...row, workspaceId }));

  await db.$transaction(async (tx) => {
    // This update locks the workspace row, so a double click waits here and then finds nothing to do.
    const claimed = await tx.workspace.updateMany({
      where: { id: workspaceId, isSampleData: false, customers: { none: {} } }, data: { isSampleData: true },
    });
    if (claimed.count === 0) throw new UserError("This workspace already has data.");
    // Parents first: rows may only point at things that already exist.
    await inBatches(scoped(data.customers), (batch) => tx.customer.createMany({ data: batch }));
    await inBatches(scoped(data.subscriptions), (batch) => tx.subscription.createMany({ data: batch }));
    await inBatches(scoped(data.transactions), (batch) => tx.transaction.createMany({ data: batch }));
    await inBatches(scoped(data.activities), (batch) => tx.activity.createMany({ data: batch }));
    // The two big tables travel as one JSON value, which is about four times faster than createMany.
    const visits = JSON.stringify(scoped(data.visits));
    const pageViews = JSON.stringify(scoped(data.pageViews).map((view) => ({ id: randomUUID(), ...view })));
    await tx.$executeRaw`INSERT INTO "Visit" SELECT * FROM jsonb_populate_recordset(NULL::"Visit", ${visits}::jsonb)`;
    await tx.$executeRaw`INSERT INTO "PageView" SELECT * FROM jsonb_populate_recordset(NULL::"PageView", ${pageViews}::jsonb)`;
    await tx.notification.createMany({ data: scoped(data.notifications) });
  }, { timeout: TIMEOUT_MS });
}

/** Removes generated data only. Workspaces with real data have isSampleData = false and are left alone. */
export async function clearSampleData(workspaceId: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const claimed = await tx.workspace.updateMany({
      where: { id: workspaceId, isSampleData: true }, data: { isSampleData: false },
    });
    if (claimed.count === 0) throw new UserError("There is no sample data to remove.");
    const where = { workspaceId };
    await tx.pageView.deleteMany({ where });
    await tx.visit.deleteMany({ where });
    await tx.customer.deleteMany({ where });
    await tx.notification.deleteMany({ where });
  }, { timeout: TIMEOUT_MS });
}
