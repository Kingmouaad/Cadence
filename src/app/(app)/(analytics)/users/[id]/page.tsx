import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/motion/reveal";
import { Avatar } from "@/components/ui/avatar";
import { PlanBadge, StatusDot } from "@/components/ui/badges";
import { buttonClass } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { addDays, dayIn, daysBetween, longDay } from "@/lib/date-range";
import { formatDuration, formatInt, formatMoney, formatRelative } from "@/lib/format";
import { PAYMENT_LABELS, PLAN_LABELS } from "@/lib/labels";
import { can } from "@/lib/permissions";
import { id as idSchema } from "@/lib/validation";
import { requireWorkspace } from "@/server/context";
import { getCustomer } from "@/server/customers";
import { EditUser } from "./edit-user";

export const metadata: Metadata = { title: "User" };

const BILLING_DAYS = 30;

/** Subscriptions renew every 30 days, counted from the day they started. */
function nextRenewal(startedOn: string, today: string): string {
  const cycles = Math.floor(daysBetween(startedOn, today) / BILLING_DAYS) + 1;
  return addDays(startedOn, cycles * BILLING_DAYS);
}

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ workspaceId, timezone, role }, { id }] = await Promise.all([requireWorkspace(), params]);
  const details = idSchema.safeParse(id).success ? await getCustomer(workspaceId, id) : null;
  if (!details) notFound();

  const { customer, stats, activities, subscription, payment } = details;
  const now = new Date();
  const day = (date: Date) => dayIn(timezone, date);
  const timeline = [
    ...activities.map((a) => ({ id: a.id, title: a.title, time: formatRelative(a.createdAt, now) })),
    { id: "joined", title: "Signed up", time: longDay(day(customer.signedUpAt)) },
  ];
  const numbers = [
    ["Sessions", formatInt(stats.sessions)],
    ["Page views", formatInt(stats.pageViews)],
    ["Avg session", formatDuration(stats.averageSec)],
    ["Days active", formatInt(stats.daysActive)],
  ];
  const billing = [
    ["Current plan", PLAN_LABELS[customer.plan]],
    ["Billing", subscription ? `${formatMoney(subscription.amountCents)}/mo` : "Free"],
    ["Renews", subscription ? longDay(nextRenewal(day(subscription.startedAt), day(now))) : "—"],
    ["Last payment", payment ? `${formatMoney(payment.amountCents)} · ${PAYMENT_LABELS[payment.status]}` : "—"],
  ];

  return (
    <>
      <PageHeader title={customer.name} subtitle={customer.email}>
        <nav aria-label="Breadcrumb" className="mb-2 flex gap-[7px] text-[12.5px] text-fg-3">
          <Link href="/users" className="hover:text-fg-2">Users</Link><span aria-hidden>/</span>
          <span aria-current="page" className="text-fg-2">{customer.name}</span>
        </nav>
      </PageHeader>
      <Reveal className="flex flex-col gap-4">
        <Card className="flex flex-wrap items-center gap-[18px] p-[22px]">
          <Avatar name={customer.name} size={60} />
          <div className="min-w-0 flex-1 basis-48">
            <div className="flex flex-wrap items-center gap-2.5"><h2 className="text-[19px] font-semibold tracking-[-.01em]">{customer.name}</h2><PlanBadge plan={customer.plan} /></div>
            <p className="mt-[5px] truncate text-[13.5px] text-fg-2">{customer.email}</p>
            <p className="mt-[9px] flex flex-wrap items-center gap-2 text-[12.5px] text-fg-3"><StatusDot status={customer.status} />· Joined {longDay(day(customer.signedUpAt))}</p>
          </div>
          <div className="flex gap-2">
            <a href={`mailto:${customer.email}`} className={buttonClass("ghost")}>Message</a>
            {can(role, "customers:edit") && <EditUser id={customer.id} name={customer.name} email={customer.email} plan={customer.plan} status={customer.status} />}
          </div>
        </Card>
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-4">
          {numbers.map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-line bg-card px-[18px] py-4">
              <dt className="text-[11px] font-semibold tracking-[.07em] text-fg-3 uppercase">{label}</dt>
              <dd className="mt-[9px] text-2xl font-semibold tracking-[-.02em]">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="grid gap-4 lap:grid-cols-[1.3fr_1fr]">
          <Card>
            <CardTitle title="Activity timeline" />
            <ol className="mt-[18px]">
              {timeline.map((event, i) => (
                <li key={event.id} className="flex gap-3.5">
                  <span className="flex shrink-0 flex-col items-center" aria-hidden>
                    <span className={`mt-1 size-[9px] rounded-full ${i === 0 ? "bg-accent" : "bg-line-strong"}`} />
                    {i < timeline.length - 1 && <span className="mt-0.5 min-h-3 w-0.5 flex-1 bg-line" />}
                  </span>
                  <div className="min-w-0 pb-5"><p className="text-[13.5px] font-medium">{event.title}</p><p className="mt-0.5 text-[12.5px] text-fg-3">{event.time}</p></div>
                </li>
              ))}
            </ol>
          </Card>
          <Card>
            <CardTitle title="Plan & billing" />
            <dl className="mt-4 flex flex-col gap-3.5 text-[13.5px]">
              {billing.map(([label, value]) => <div key={label} className="flex justify-between gap-3"><dt className="text-fg-2">{label}</dt><dd className="font-medium">{value}</dd></div>)}
            </dl>
          </Card>
        </div>
      </Reveal>
    </>
  );
}
