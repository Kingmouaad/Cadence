import type { ReactNode } from "react";
import { AccountMenu } from "@/components/shell/account-menu";
import { AppShell } from "@/components/shell/app-shell";
import { CommandPalette } from "@/components/shell/command-palette";
import { NotificationsMenu } from "@/components/shell/notifications-menu";
import { RangePicker } from "@/components/shell/range-picker";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { dayIn } from "@/lib/date-range";
import { formatRelative } from "@/lib/format";
import { requireUser, requireWorkspace } from "@/server/context";
import { getNotifications } from "@/server/notifications";
import { listWorkspaces } from "@/server/workspaces";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const [user, { workspaceId, timezone }] = await Promise.all([requireUser(), requireWorkspace()]);
  const [notifications, workspaces] = await Promise.all([getNotifications(workspaceId, user.id), listWorkspaces(user.id)]);
  const now = new Date();
  return (
    <AppShell
      topbar={
        <>
          <CommandPalette />
          <div className="flex-1" />
          <div className="order-last flex w-full justify-center pb-2 empty:hidden sm:order-none sm:w-auto sm:pb-0">
            <RangePicker today={dayIn(timezone, now)} />
          </div>
          <ThemeToggle />
          <NotificationsMenu
            hasUnread={notifications.hasUnread}
            items={notifications.items.map(({ createdAt, ...item }) => ({ ...item, time: formatRelative(createdAt, now) }))}
          />
          <AccountMenu name={user.name} email={user.email} image={user.image} workspaces={workspaces} activeWorkspaceId={workspaceId} />
        </>
      }
    >
      {children}
    </AppShell>
  );
}
