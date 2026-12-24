import "server-only";
import { db } from "./db";
import { isUniqueViolation, UserError } from "./errors";
import { randomToken } from "./secrets";

export async function createWorkspace(userId: string, name: string): Promise<void> {
  const slug = `workspace-${randomToken().replace(/[^a-z0-9]/gi, "").slice(0, 10).toLowerCase()}`;
  await db.workspace.create({
    data: { name, slug, memberships: { create: { userId, role: "OWNER" } }, activeUsers: { connect: { id: userId } } },
  });
}

export function listWorkspaces(userId: string) {
  return db.workspace.findMany({
    where: { memberships: { some: { userId } } },
    select: { id: true, name: true },
    orderBy: { createdAt: "asc" },
  });
}

export async function switchWorkspace(userId: string, workspaceId: string): Promise<void> {
  const { count } = await db.user.updateMany({
    where: { id: userId, memberships: { some: { workspaceId } } },
    data: { activeWorkspaceId: workspaceId },
  });
  if (count === 0) throw new UserError("You are not a member of that workspace.");
}

export function getWorkspaceSettings(workspaceId: string) {
  return db.workspace.findUniqueOrThrow({
    where: { id: workspaceId },
    select: { name: true, slug: true, timezone: true },
  });
}

export async function updateWorkspace(
  workspaceId: string,
  data: { name: string; slug: string; timezone: string },
): Promise<void> {
  try {
    await db.workspace.update({ where: { id: workspaceId }, data });
  } catch (error) {
    if (isUniqueViolation(error)) throw new UserError("That URL is already taken.");
    throw error;
  }
}

/** The typed name is checked here as well as in the dialog, because the dialog can be bypassed. */
async function confirmName(workspaceId: string, typed: string): Promise<void> {
  const { name } = await db.workspace.findUniqueOrThrow({ where: { id: workspaceId }, select: { name: true } });
  if (typed.trim() !== name) throw new UserError("The name you typed does not match.");
}

export async function transferWorkspace(
  workspaceId: string, ownerId: string, membershipId: string, typedName: string,
): Promise<void> {
  await confirmName(workspaceId, typedName);
  await db.$transaction(async (tx) => {
    // Both updates repeat their conditions, so two transfers at once cannot create two owners.
    const demoted = await tx.membership.updateMany({
      where: { workspaceId, userId: ownerId, role: "OWNER" }, data: { role: "ADMIN" },
    });
    const promoted = await tx.membership.updateMany({
      where: { id: membershipId, workspaceId, userId: { not: ownerId } }, data: { role: "OWNER" },
    });
    if (demoted.count !== 1 || promoted.count !== 1) throw new UserError("Choose another member of this workspace.");
  });
}

/** Everything else in the workspace is removed by ON DELETE CASCADE in the database. */
export async function deleteWorkspace(workspaceId: string, typedName: string): Promise<void> {
  await confirmName(workspaceId, typedName);
  await db.workspace.delete({ where: { id: workspaceId } });
}
