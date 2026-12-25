"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { customerQuerySchema } from "@/lib/customer-query";
import { id, workspaceName } from "@/lib/validation";
import { requirePermission, requireUser, requireWorkspace } from "@/server/context";
import { listCustomers } from "@/server/customers";
import { parse, toResult } from "@/server/errors";
import { markNotificationsRead } from "@/server/notifications";
import { clearSampleData, loadSampleData } from "@/server/sample-data";
import { createWorkspace, switchWorkspace } from "@/server/workspaces";

export async function markRead() {
  return toResult(async () => {
    const { workspaceId, userId } = await requireWorkspace();
    await markNotificationsRead(workspaceId, userId);
    revalidatePath("/", "layout");
  });
}

export async function switchTo(workspaceId: string) {
  return toResult(async () => {
    const user = await requireUser();
    await switchWorkspace(user.id, parse(id, workspaceId));
    revalidatePath("/", "layout");
    redirect("/overview");
  });
}

export async function newWorkspace(name: string) {
  return toResult(async () => {
    const user = await requireUser();
    await createWorkspace(user.id, parse(workspaceName, name));
    revalidatePath("/", "layout");
    redirect("/overview");
  });
}

/** The first few users that match, for the command palette. Every member may read them, as on the Users screen. */
export async function searchCustomers(text: string) {
  return toResult(async () => {
    const { workspaceId } = await requireWorkspace();
    const { rows } = await listCustomers(workspaceId, parse(customerQuerySchema, { q: text }));
    return rows.slice(0, 5).map(({ id, name, email }) => ({ id, name, email }));
  });
}

export async function addSampleData() {
  return toResult(async () => {
    const { workspaceId, timezone } = await requirePermission("sampleData:manage");
    await loadSampleData(workspaceId, timezone, new Date());
    revalidatePath("/", "layout");
  });
}

export async function removeSampleData() {
  return toResult(async () => {
    const { workspaceId } = await requirePermission("sampleData:manage");
    await clearSampleData(workspaceId);
    revalidatePath("/", "layout");
  });
}
