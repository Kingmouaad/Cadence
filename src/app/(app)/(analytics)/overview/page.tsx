import type { Metadata } from "next";
import Link from "next/link";
import { TrendCard } from "@/components/charts/trend-card";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { Reveal } from "@/components/motion/reveal";
import { Avatar } from "@/components/ui/avatar";
import { PlanBadge, StatusDot } from "@/components/ui/badges";
import { BarRow } from "@/components/ui/bar-row";
import { Card, CardBar, CardTitle } from "@/components/ui/card";
import { Icon } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/page-header";
import { Table, Td, Tr } from "@/components/ui/table";
import { formatInt } from "@/lib/format";
import { getOverview } from "@/server/analytics";
import { recentCustomers } from "@/server/customers";
import { pageRange, type SearchParams } from "@/server/page-range";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage({ searchParams }: { searchParams: SearchParams }) {
  const { scope, range, now } = await pageRange(searchParams);
  const [{ kpis, signups, topPages }, recent] = await Promise.all([
    getOverview(scope, range, now),
    recentCustomers(scope.workspaceId, range.end),
  ]);
  const mostVisitors = topPages[0]?.visitors ?? 0;

  return (
    <>
      <PageHeader title="Overview" subtitle="Your product at a glance" />
      <Reveal className="flex flex-col gap-[18px]">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(224px,1fr))] gap-4">
          {kpis.map((kpi) => <KpiCard key={kpi.label} {...kpi} />)}
        </div>
        <div className="grid gap-4 lap:grid-cols-[2fr_1fr]">
          <TrendCard title="New signups per day" hint={range.label} total={signups.total} delta={signups.delta} series={signups.series} />
          <Card>
            <CardTitle title="Top pages" hint="By unique visitors" />
            <ul className="mt-[18px] flex flex-col gap-[15px]">
              {topPages.map((page) => (
                <BarRow key={page.path} label={page.path} value={formatInt(page.visitors)} percent={(page.visitors / mostVisitors) * 100} />
              ))}
            </ul>
            {topPages.length === 0 && <p className="text-[13px] text-fg-3">No page views in this period.</p>}
          </Card>
        </div>
        <Card className="">
          <CardBar>
            <CardTitle title="Recent users" />
            <Link href="/users" className="inline-flex items-center gap-1 text-[13px] font-medium text-accent-2 hover:underline">View all<Icon name="chevronRight" size={14} /></Link>
          </CardBar>
          <Table label="Recent users" minWidth={640}>
            <tbody>
              {recent.map((user) => (
                <Tr key={user.id}>
                  <Td><Link href={`/users/${user.id}`} className="flex items-center gap-[11px] font-medium hover:underline"><Avatar name={user.name} />{user.name}</Link></Td>
                  <Td muted>{user.email}</Td>
                  <Td><PlanBadge plan={user.plan} /></Td>
                  <Td><StatusDot status={user.status} /></Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </Reveal>
    </>
  );
}
