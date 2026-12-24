import { Bar } from "@/components/ui/bar-row";
import { DemoTag, PaymentPill, PlanBadge } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card, CardBar, CardTitle } from "@/components/ui/card";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { dayIn, longDay } from "@/lib/date-range";
import { formatInt, formatMoney } from "@/lib/format";
import { getBilling } from "@/server/billing";

export async function BillingPanel({ workspaceId, timezone }: { workspaceId: string; timezone: string }) {
  const { plan, limits, members, events, invoices } = await getBilling(workspaceId, timezone, new Date());
  const usage = [
    { label: "Seats", used: members, limit: limits.seats },
    { label: "Events this month", used: events, limit: limits.eventsPerMonth },
  ];
  return (
    <div className="flex max-w-[860px] flex-col gap-4">
      <p className="rounded-xl border border-line bg-card px-3.5 py-2.5 text-[12.5px] text-fg-2">
        <DemoTag /> <span className="ml-1.5">Payments are not connected. Usage is real; the plan, card and invoices are examples, and nothing is charged.</span>
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between gap-3"><CardTitle title="Current plan" /><PlanBadge plan={plan} /></div>
          <p className="mt-2.5 text-[26px] font-semibold tracking-[-.02em]">{formatMoney(limits.seatPriceCents)}<span className="text-[13px] font-medium text-fg-3"> /seat·mo</span></p>
          <dl className="mt-4 flex flex-col gap-3">
            {usage.map(({ label, used, limit }) => (
              <div key={label}>
                <div className="mb-[5px] flex justify-between text-[12.5px]"><dt className="text-fg-2">{label}</dt><dd className="font-semibold">{formatInt(used)} of {formatInt(limit)}</dd></div>
                <div className="flex" aria-hidden><Bar percent={(used / limit) * 100} height={7} /></div>
              </div>
            ))}
          </dl>
          <div className="mt-[18px] flex gap-2"><Button variant="primary" disabled>Upgrade</Button><Button disabled>Compare plans</Button></div>
        </Card>
        <Card>
          <CardTitle title="Payment method" />
          <div className="mt-4 flex items-center gap-3.5 rounded-xl border border-line bg-card-2 p-3.5">
            <span aria-hidden className="flex h-[30px] w-11 items-center justify-center rounded-md border border-line-strong bg-linear-135 from-[#232338] to-[#3a3a5c] text-[9px] font-bold tracking-[.08em] text-white">DEMO</span>
            <div className="flex-1"><p className="text-[13.5px] font-medium">Example card ···· 4242</p><p className="mt-px text-[12.5px] text-fg-3">Not a real card</p></div>
            <Button disabled>Update</Button>
          </div>
          <p className="mt-3.5 text-[12.5px] text-fg-3">A bill for {members} {members === 1 ? "seat" : "seats"} would be <span className="font-medium text-fg-2">{formatMoney(limits.seatPriceCents * members)}</span> a month.</p>
        </Card>
      </div>
      <Card className="">
        <CardBar><CardTitle title="Invoices" /><DemoTag /></CardBar>
        {invoices.length === 0 ? <p className="px-[18px] py-10 text-center text-[13px] text-fg-3">No invoices yet.</p> : (
          <Table label="Invoices" minWidth={460}>
            <thead><tr><Th>Number</Th><Th>Date</Th><Th>Amount</Th><Th>Status</Th></tr></thead>
            <tbody>
              {invoices.map((invoice) => (
                <Tr key={invoice.id}>
                  <Td className="font-medium">{invoice.number}</Td>
                  <Td muted>{longDay(dayIn(timezone, invoice.issuedAt))}</Td>
                  <Td>{formatMoney(invoice.amountCents)}</Td>
                  <Td><PaymentPill status={invoice.status} /></Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
