import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Reveal } from "@/components/motion/reveal";
import { PageHeader } from "@/components/ui/page-header";
import { dayIn, longDay } from "@/lib/date-range";
import { formatRelative } from "@/lib/format";
import { can } from "@/lib/permissions";
import { getPreferences } from "@/server/account";
import { listApiKeys } from "@/server/api-keys";
import { requireWorkspace, type WorkspaceContext } from "@/server/context";
import type { SearchParams } from "@/server/page-range";
import { listTeam } from "@/server/team";
import { getWorkspaceSettings } from "@/server/workspaces";
import { ApiKeysPanel } from "./api-keys-panel";
import { BillingPanel } from "./billing-panel";
import { DangerPanel } from "./danger-panel";
import { GeneralForm } from "./general-form";
import { NotificationsPanel } from "./notifications-panel";
import { TeamPanel } from "./team-panel";

export const metadata: Metadata = { title: "Settings" };

type Tab = { label: string; render: (context: WorkspaceContext) => Promise<ReactNode> };

/** One entry per tab. Only the open tab runs its queries. */
const TABS = {
  general: { label: "General", render: renderGeneral },
  team: { label: "Team", render: renderTeam },
  billing: { label: "Billing", render: async ({ workspaceId, timezone }) => <BillingPanel workspaceId={workspaceId} timezone={timezone} /> },
  notifications: { label: "Notifications", render: async ({ userId }) => <NotificationsPanel preferences={await getPreferences(userId)} /> },
  api: { label: "API keys", render: renderApiKeys },
  danger: { label: "Danger zone", render: renderDanger },
} satisfies Record<string, Tab>;

async function renderGeneral({ workspaceId, role }: WorkspaceContext) {
  return <GeneralForm {...await getWorkspaceSettings(workspaceId)} canEdit={can(role, "workspace:update")} />;
}

async function renderTeam({ workspaceId, userId, role }: WorkspaceContext) {
  const { members, invitations } = await listTeam(workspaceId);
  const canManage = can(role, "members:manage");
  return (
    <TeamPanel
      canManage={canManage}
      invitations={invitations}
      members={members.map(({ userId: memberUserId, ...m }) => ({ ...m, canEdit: canManage && m.role !== "OWNER" && memberUserId !== userId }))}
    />
  );
}

async function renderApiKeys({ workspaceId, timezone, role }: WorkspaceContext) {
  const now = new Date();
  const keys = await listApiKeys(workspaceId);
  return (
    <ApiKeysPanel
      canManage={can(role, "apiKeys:manage")}
      keys={keys.map(({ createdAt, lastUsedAt, ...key }) => ({
        ...key,
        created: longDay(dayIn(timezone, createdAt)),
        lastUsed: lastUsedAt ? formatRelative(lastUsedAt, now) : "Never",
      }))}
    />
  );
}

async function renderDanger({ workspaceId, workspaceName, role }: WorkspaceContext) {
  const { members } = await listTeam(workspaceId);
  return (
    <DangerPanel
      workspaceName={workspaceName}
      canTransfer={can(role, "workspace:transfer")}
      canDelete={can(role, "workspace:delete")}
      candidates={members.filter((m) => m.role !== "OWNER").map(({ id, name, email }) => ({ id, name, email }))}
    />
  );
}

export default async function SettingsPage({ searchParams }: { searchParams: SearchParams }) {
  const [context, { tab }] = await Promise.all([requireWorkspace(), searchParams]);
  const keys = Object.keys(TABS) as (keyof typeof TABS)[];
  const current = keys.find((key) => key === tab) ?? "general";

  return (
    <>
      <PageHeader title="Settings" subtitle="Configure your workspace" />
      <nav aria-label="Settings sections" className="scroll-x mb-5 flex gap-0.5 max-sm:flex-wrap border-b border-line">
        {keys.map((key) => (
          <Link
            key={key} href={`/settings?tab=${key}`} scroll={false} aria-current={key === current ? "page" : undefined}
            className={`tap px-3.5 py-2.5 text-[13px] max-sm:py-3 whitespace-nowrap transition-colors -outline-offset-2 ${key === current ? "font-semibold text-fg shadow-[inset_0_-2px_0_var(--accent)]" : "font-medium text-fg-2 hover:text-fg"}`}
          >{TABS[key].label}</Link>
        ))}
      </nav>
      {/* The key gives each tab its own entrance animation. */}
      <Reveal key={current}>{await TABS[current].render(context)}</Reveal>
    </>
  );
}
