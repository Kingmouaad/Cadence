import type { Metadata } from "next";
import { Donut } from "@/components/charts/donut";
import { TrendCard } from "@/components/charts/trend-card";
import { CohortGrid } from "@/components/dashboard/cohort-grid";
import { Reveal } from "@/components/motion/reveal";
import { BarRow, StackedBar } from "@/components/ui/bar-row";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { formatInt } from "@/lib/format";
import { DEVICE_LABELS } from "@/lib/labels";
import { percentOf, shares } from "@/lib/metrics";
import { getTraffic } from "@/server/analytics";
import { pageRange, type SearchParams } from "@/server/page-range";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage({ searchParams }: { searchParams: SearchParams }) {
  const { scope, range, today } = await pageRange(searchParams);
  const { sessions, funnel, devices, browsers, countries, cohorts } = await getTraffic(scope, range);
  const visited = funnel[0].value;
  const deviceShares = shares(devices.map((d) => d.value));

  return (
    <>
      <PageHeader title="Analytics" subtitle="Traffic, conversion, and retention" />
      <Reveal className="flex flex-col gap-4">
        <TrendCard title="Sessions" hint={range.label} total={sessions.total} delta={sessions.delta} series={sessions.series} openEnded={range.to === today} />
        <div className="grid gap-4 lap:grid-cols-[1.2fr_1fr]">
          <Card>
            <CardTitle title="Conversion funnel" hint="Visitors in this period, and how far they have come" />
            <ol className="mt-[18px] flex flex-col gap-3.5">
              {funnel.map((step, i) => (
                <StackedBar
                  key={step.label} label={step.label} value={formatInt(step.value)}
                  share={`${percentOf(step.value, visited)}%`} percent={visited ? (step.value / visited) * 100 : 0}
                  note={i > 0 ? `${percentOf(step.value, funnel[i - 1].value)}% from previous step` : undefined}
                />
              ))}
            </ol>
          </Card>
          <Card>
            <CardTitle title="Devices & browsers" hint="Share of sessions" />
            <Donut segments={devices.map((d, i) => ({ label: DEVICE_LABELS[d.device], percent: deviceShares[i] }))} />
            <div className="mt-4 mb-3.5 h-px bg-line" />
            <ul className="flex flex-col gap-[11px]">
              {browsers.map((b) => (
                <BarRow key={b.label} label={b.label} labelWidth={64} value={`${percentOf(b.value, sessions.total)}%`} percent={(b.value / browsers[0].value) * 100} />
              ))}
            </ul>
          </Card>
        </div>
        <div className="grid gap-4 lap:grid-cols-[2fr_1fr]">
          <Card>
            <CardTitle title="Retention cohorts" hint="Weekly signup cohorts · % who came back" />
            <CohortGrid cohorts={cohorts} />
          </Card>
          <Card>
            <CardTitle title="Sessions by country" hint="Top 7 this period" />
            <ul className="mt-[18px] flex flex-col gap-3.5">
              {countries.map((c) => (
                <BarRow key={c.label} label={c.label} labelWidth={104} value={formatInt(c.value)} percent={(c.value / countries[0].value) * 100} />
              ))}
            </ul>
          </Card>
        </div>
      </Reveal>
    </>
  );
}
