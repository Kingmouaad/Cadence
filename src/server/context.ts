import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Role } from "@/generated/prisma/enums";
import { can, type Permission } from "@/lib/permissions";
import { auth } from "./auth";
import { db } from "./db";
import { UserError } from "./errors";

/** The signed-in user, or null. `cache` means one lookup per request, however many callers. */
export const getSessionUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
});

export const requireUser = cache(async () => {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");
  return user;
});

export type WorkspaceContext = {
  userId: string;
  role: Role;
  workspaceId: string;
  workspaceName: string;
  timezone: string;
  isSampleData: boolean;
};

/**
 * The tenant boundary. Every page and action gets its workspaceId from here, never from the browser:
 * it is only returned when this user really has a membership in that workspace.
 */
export const requireWorkspace = cache(async (): Promise<WorkspaceContext> => {
  const { id: userId } = await requireUser();
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      activeWorkspaceId: true,
      memberships: { select: { role: true, workspace: true }, orderBy: { createdAt: "asc" } },
    },
  });
  const membership =
    user.memberships.find((m) => m.workspace.id === user.activeWorkspaceId) ?? user.memberships[0];
  if (!membership) redirect("/welcome");
  const { role, workspace } = membership;
  return {
    userId, role,
    workspaceId: workspace.id,
    workspaceName: workspace.name,
    timezone: workspace.timezone,
    isSampleData: workspace.isSampleData,
  };
});

/** Like requireWorkspace, but also checks the member's role. Used by every mutation. */
export async function requirePermission(permission: Permission): Promise<WorkspaceContext> {
  const context = await requireWorkspace();
  if (!can(context.role, permission)) throw new UserError("Your role does not allow this.");
  return context;
}
