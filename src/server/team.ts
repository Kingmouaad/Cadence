import "server-only";
import type { Role } from "@/generated/prisma/enums";
import { db } from "./db";
import { isUniqueViolation, UserError } from "./errors";
import { hashSecret, randomToken } from "./secrets";

const INVITE_DAYS = 7;

export async function listTeam(workspaceId: string) {
  const [members, invitations] = await Promise.all([
    db.membership.findMany({
      where: { workspaceId },
      select: { id: true, role: true, userId: true, user: { select: { name: true, email: true, image: true } } },
      orderBy: { createdAt: "asc" },
    }),
    db.invitation.findMany({
      where: { workspaceId },
      select: { id: true, role: true, email: true, expiresAt: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const now = new Date();
  return {
    members: members.map(({ user, ...member }) => ({ ...member, ...user })),
    invitations: invitations.map(({ expiresAt, ...invite }) => ({ ...invite, expired: expiresAt < now })),
  };
}

/** Returns the one-time token for the invite link. Only its hash is stored. */
export async function inviteMember(workspaceId: string, email: string, role: Role): Promise<string> {
  if (await db.membership.findFirst({ where: { workspaceId, user: { email } } })) {
    throw new UserError("That person is already a member.");
  }
  const token = randomToken();
  const data = { role, tokenHash: hashSecret(token), expiresAt: new Date(Date.now() + INVITE_DAYS * 86_400_000) };
  // Inviting the same address again replaces the old link.
  await db.invitation.upsert({
    where: { workspaceId_email: { workspaceId, email } },
    create: { workspaceId, email, ...data },
    update: data,
  });
  return token;
}

export async function revokeInvitation(workspaceId: string, id: string): Promise<void> {
  await db.invitation.deleteMany({ where: { id, workspaceId } });
}

/** Owners are never matched, and nobody can edit their own row. */
const editable = (workspaceId: string, id: string, actorId: string) =>
  ({ id, workspaceId, role: { not: "OWNER" }, userId: { not: actorId } }) as const;

export async function changeRole(workspaceId: string, actorId: string, id: string, role: Role): Promise<void> {
  const { count } = await db.membership.updateMany({ where: editable(workspaceId, id, actorId), data: { role } });
  if (count === 0) throw new UserError("That member's role cannot be changed.");
}

export async function removeMember(workspaceId: string, actorId: string, id: string): Promise<void> {
  const { count } = await db.membership.deleteMany({ where: editable(workspaceId, id, actorId) });
  if (count === 0) throw new UserError("That member cannot be removed.");
}

export function findInvitation(token: string) {
  return db.invitation.findFirst({
    where: { tokenHash: hashSecret(token), expiresAt: { gt: new Date() } },
    select: { id: true, email: true, role: true, workspaceId: true, workspace: { select: { name: true } } },
  });
}

/** The link alone is not enough: the signed-in email must be the invited one. */
export async function acceptInvitation(token: string, userId: string, userEmail: string): Promise<void> {
  const invitation = await findInvitation(token);
  if (!invitation) throw new UserError("This invitation has expired or was already used.");
  if (invitation.email !== userEmail.toLowerCase()) throw new UserError(`This invitation is for ${invitation.email}.`);
  const { id, workspaceId, role } = invitation;
  try {
    await db.$transaction(async (tx) => {
      const used = await tx.invitation.deleteMany({ where: { id } });
      if (used.count === 0) throw new UserError("This invitation was already used.");
      await tx.membership.create({ data: { workspaceId, userId, role } });
      await tx.user.update({ where: { id: userId }, data: { activeWorkspaceId: workspaceId } });
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new UserError("You are already a member of this workspace.");
    throw error;
  }
}
