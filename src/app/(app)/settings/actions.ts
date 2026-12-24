"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { apiKeyName, assignableRole, id, inviteSchema, preferenceSchema, workspaceSchema } from "@/lib/validation";
import { setPreference } from "@/server/account";
import { createApiKey, revokeApiKey } from "@/server/api-keys";
import { requirePermission, requireUser } from "@/server/context";
import { parse, toResult } from "@/server/errors";
import { changeRole, inviteMember, removeMember, revokeInvitation } from "@/server/team";
import { deleteWorkspace, transferWorkspace, updateWorkspace } from "@/server/workspaces";

// Every action has the same three steps: check permission, validate input, call one server function.

export async function saveWorkspace(input: z.input<typeof workspaceSchema>) {
  return toResult(async () => {
    const { workspaceId } = await requirePermission("workspace:update");
    await updateWorkspace(workspaceId, parse(workspaceSchema, input));
    revalidatePath("/", "layout");
  });
}

/** Returns the path of the invite link. */
export async function invite(input: z.input<typeof inviteSchema>) {
  return toResult(async () => {
    const { workspaceId } = await requirePermission("members:manage");
    const { email, role } = parse(inviteSchema, input);
    const token = await inviteMember(workspaceId, email, role);
    revalidatePath("/settings");
    return `/invite/${token}`;
  });
}

export async function cancelInvite(invitationId: string) {
  return toResult(async () => {
    const { workspaceId } = await requirePermission("members:manage");
    await revokeInvitation(workspaceId, parse(id, invitationId));
    revalidatePath("/settings");
  });
}

export async function setRole(membershipId: string, role: string) {
  return toResult(async () => {
    const { workspaceId, userId } = await requirePermission("members:manage");
    await changeRole(workspaceId, userId, parse(id, membershipId), parse(assignableRole, role));
    revalidatePath("/settings");
  });
}

export async function remove(membershipId: string) {
  return toResult(async () => {
    const { workspaceId, userId } = await requirePermission("members:manage");
    await removeMember(workspaceId, userId, parse(id, membershipId));
    revalidatePath("/settings");
  });
}

/** Returns the full key, once. */
export async function createKey(name: string) {
  return toResult(async () => {
    const { workspaceId } = await requirePermission("apiKeys:manage");
    const key = await createApiKey(workspaceId, parse(apiKeyName, name));
    revalidatePath("/settings");
    return key;
  });
}

export async function revokeKey(keyId: string) {
  return toResult(async () => {
    const { workspaceId } = await requirePermission("apiKeys:manage");
    await revokeApiKey(workspaceId, parse(id, keyId));
    revalidatePath("/settings");
  });
}

export async function savePreference(input: z.input<typeof preferenceSchema>) {
  return toResult(async () => {
    const user = await requireUser();
    const { key, on } = parse(preferenceSchema, input);
    await setPreference(user.id, key, on);
    revalidatePath("/settings");
  });
}

export async function transferOwnership(membershipId: string, typedName: string) {
  return toResult(async () => {
    const { workspaceId, userId } = await requirePermission("workspace:transfer");
    await transferWorkspace(workspaceId, userId, parse(id, membershipId), String(typedName));
    revalidatePath("/", "layout");
  });
}

export async function removeWorkspace(typedName: string) {
  return toResult(async () => {
    const { workspaceId } = await requirePermission("workspace:delete");
    await deleteWorkspace(workspaceId, String(typedName));
    revalidatePath("/", "layout");
    redirect("/overview");
  });
}
