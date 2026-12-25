import type { Metadata } from "next";
import Link from "next/link";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { RhythmCard } from "@/components/dashboard/rhythm-card";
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
  const { scope, range, now, today } = await pageRange(searchParams);
  const [{ kpis, signups, topPages }, recent] = await Promise.all([
    getOverview(scope, range, now),
    recentCustomers(scope.workspaceId, range.end),
  ]);
  const mrr = kpis.find((kpi) => kpi.label === "MRR")?.trend ?? [0];
  const mostVisitors = topPages[0]?.visitors ?? 0;

  return (
    <>
      <PageHeader title="Overview" subtitle="The rhythm of your business" />
      <Reveal className="flex flex-col gap-[18px]">
        <RhythmCard
          hint={range.label} today={today} series={signups.series} total={signups.total}
          tempoBefore={signups.previous / range.days} mrr={{ from: mrr[0], to: mrr[mrr.length - 1] }}
        />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {kpis.map((kpi) => <KpiCard key={kpi.label} {...kpi} />)}
        </div>
        <div className="grid gap-4 lap:grid-cols-[1fr_1.7fr]">
          <Card>
            <CardTitle title="Top pages" hint="By unique visitors" />
            <ul className="mt-[18px] flex flex-col gap-[15px]">
              {topPages.map((page) => (
                <BarRow key={page.path} label={page.path} value={formatInt(page.visitors)} percent={(page.visitors / mostVisitors) * 100} />
              ))}
            </ul>
            {topPages.length === 0 && <p className="text-[13px] text-fg-3">No page views in this period.</p>}
          </Card>
        <Card className="">
          <CardBar>
            <CardTitle title="Recent users" />
            <Link href="/users" className="inline-flex items-center gap-1 text-[13px] font-medium text-accent-2 hover:underline">View all<Icon name="chevronRight" size={14} /></Link>
          </CardBar>
          <Table label="Recent users" minWidth={560}>
            <tbody>
              {recent.map((user) => (
                <Tr key={user.id}>
                  <Td><Link href={`/users/${user.id}`} className="flex items-center gap-[11px] font-medium hover:underline"><Avatar name={user.name} />{user.name}</Link></Td>
                  <Td muted className="max-sm:basis-full">{user.email}</Td>
                  <Td><PlanBadge plan={user.plan} /></Td>
                  <Td><StatusDot status={user.status} /></Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
        </div>
      </Reveal>
    </>
  );
}
