import "server-only";
import { db } from "./db";

export async function getNotifications(workspaceId: string, userId: string) {
  const [items, membership] = await Promise.all([
    db.notification.findMany({
      where: { workspaceId }, orderBy: { createdAt: "desc" }, take: 6,
      select: { id: true, title: true, tone: true, createdAt: true },
    }),
    db.membership.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } }, select: { notificationsReadAt: true },
    }),
  ]);
  const readAt = membership?.notificationsReadAt;
  return { items, hasUnread: readAt !== undefined && items.some((item) => item.createdAt > readAt) };
}

export async function markNotificationsRead(workspaceId: string, userId: string): Promise<void> {
  await db.membership.updateMany({ where: { workspaceId, userId }, data: { notificationsReadAt: new Date() } });
}
