"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { toCsv } from "@/lib/csv";
import { type CustomerQuery, customerQuerySchema } from "@/lib/customer-query";
import { dayIn, longDay } from "@/lib/date-range";
import { PLAN_LABELS, STATUS_LABELS } from "@/lib/labels";
import { customerSchema, id } from "@/lib/validation";
import { requirePermission } from "@/server/context";
import { customersForExport, updateCustomer } from "@/server/customers";
import { parse, toResult } from "@/server/errors";

const selectionSchema = z.array(id).max(10_000);

/** Exports the ticked rows, or everything the current filters match when nothing is ticked. */
export async function exportCustomers(query: CustomerQuery, selectedIds: string[]) {
  return toResult(async () => {
    const { workspaceId, timezone } = await requirePermission("customers:export");
    const rows = await customersForExport(workspaceId, parse(customerQuerySchema, query), parse(selectionSchema, selectedIds));
    return toCsv([
      ["Name", "Email", "Plan", "Signup date", "Status"],
      ...rows.map((row) => [row.name, row.email, PLAN_LABELS[row.plan], longDay(dayIn(timezone, row.signedUpAt)), STATUS_LABELS[row.status]]),
    ]);
  });
}

export async function saveCustomer(input: z.input<typeof customerSchema>) {
  return toResult(async () => {
    const { workspaceId } = await requirePermission("customers:edit");
    await updateCustomer(workspaceId, parse(customerSchema, input));
    revalidatePath("/", "layout");
  });
}
