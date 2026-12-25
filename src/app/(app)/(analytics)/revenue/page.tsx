import type { Metadata } from "next";
import Link from "next/link";
import { TrendCard } from "@/components/charts/trend-card";
import { Reveal } from "@/components/motion/reveal";
import { DeltaPill, PaymentPill, PlanBadge } from "@/components/ui/badges";
import { StackedBar } from "@/components/ui/bar-row";
import { Card, CardBar, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { dayIn, longDay } from "@/lib/date-range";
import { formatInt, formatMoney, formatMoneyCompact, formatMoneyExact } from "@/lib/format";
import { ITEM_LABELS } from "@/lib/labels";
import { percentDelta, shares } from "@/lib/metrics";
import { pageRange, type SearchParams } from "@/server/page-range";
import { getRevenue } from "@/server/revenue";

export const metadata: Metadata = { title: "Revenue" };

export default async function RevenuePage({ searchParams }: { searchParams: SearchParams }) {
  const { scope, range, now } = await pageRange(searchParams);
  const revenue = await getRevenue(scope.workspaceId, scope.timezone, range, now);
  const { mrr, churn, ltv, history, byItem, transactions } = revenue;
  const itemShares = shares(byItem.map((i) => i.cents));
  const biggestItem = Math.max(...byItem.map((i) => i.cents), 1);
  const [lastMonth, thisMonth] = [history[history.length - 2].value, history[history.length - 1].value];

  const cards = [
    { label: "MRR", value: formatMoney(mrr.cents), delta: mrr.delta, hint: "vs previous period" },
    { label: "ARR run rate", value: formatMoneyCompact(mrr.cents * 12), delta: mrr.delta, hint: "vs previous period" },
    { label: "Customer churn", value: `${churn.percent.toFixed(1)}%`, delta: churn.delta, hint: "lower is better", lowerIsBetter: true },
    { label: "LTV", value: ltv.cents === null ? "—" : formatMoney(ltv.cents), delta: ltv.delta, hint: "per customer" },
  ];
  const facts = [
    ["Paying customers", formatInt(revenue.payingCustomers)],
    ["ARPU", formatMoneyExact(revenue.arpuCents)],
    ["Failed payments", formatInt(revenue.failedPayments)],
  ];

  return (
    <>
      <PageHeader title="Revenue" subtitle="MRR, churn, and recent transactions" />
      <Reveal className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {cards.map((card) => (
            <Card key={card.label} className="px-[18px] pt-[18px] pb-4 transition hover:border-line-strong hover:shadow-panel">
              <h2 className="text-[11px] font-semibold tracking-[.07em] text-fg-3 uppercase">{card.label}</h2>
              <p className="mt-3 text-[24px] sm:text-[27px] leading-none font-semibold tracking-[-.02em]">{card.value}</p>
              <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-3"><DeltaPill delta={card.delta} lowerIsBetter={card.lowerIsBetter} />{card.hint}</p>
            </Card>
          ))}
        </div>
        <div className="grid gap-4 lap:grid-cols-[2fr_1fr]">
          <TrendCard
            title="MRR growth" hint="Last 12 months, compared with last month" money series={history} total={thisMonth}
            delta={percentDelta(thisMonth, lastMonth)}
          />
          <Card>
            <CardTitle title="MRR by plan" hint={range.label} />
            <ul className="mt-[18px] flex flex-col gap-4">
              {byItem.map(({ item, cents }, i) => (
                <StackedBar key={item} label={ITEM_LABELS[item]} value={formatMoney(cents)} share={`${itemShares[i]}%`} percent={(cents / biggestItem) * 100} />
              ))}
            </ul>
            <div className="mt-[18px] mb-3.5 h-px bg-line" />
            <dl className="flex flex-col gap-3 text-[13px]">
              {facts.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3"><dt className="text-fg-2">{label}</dt><dd className="font-semibold">{value}</dd></div>
              ))}
            </dl>
          </Card>
        </div>
        <Card className="">
          <CardBar><CardTitle title="Recent transactions" /><span className="text-[12.5px] text-fg-3">{range.label}</span></CardBar>
          <Table label="Recent transactions" minWidth={680}>
            <thead><tr><Th>Customer</Th><Th>Plan</Th><Th>Amount</Th><Th>Date</Th><Th>Status</Th></tr></thead>
            <tbody>
              {transactions.map(({ id, customer, item, amountCents, createdAt, status }) => (
                <Tr key={id}>
                  <Td><Link href={`/users/${customer.id}`} className="font-medium hover:underline">{customer.name}</Link></Td>
                  <Td><PlanBadge plan={item} /></Td>
                  <Td>{formatMoney(amountCents)}</Td>
                  <Td muted>{longDay(dayIn(scope.timezone, createdAt))}</Td>
                  <Td><PaymentPill status={status} /></Td>
                </Tr>
              ))}
              {transactions.length === 0 && <tr><Td colSpan={5} muted className="py-10 text-center">No transactions in this period.</Td></tr>}
            </tbody>
          </Table>
        </Card>
      </Reveal>
    </>
  );
}
