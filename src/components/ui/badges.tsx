import type { CustomerStatus, PaymentStatus, Role, SubscriptionItem } from "@/generated/prisma/enums";
import { ITEM_LABELS, PAYMENT_LABELS, PLAN_LABELS, ROLE_LABELS, STATUS_LABELS } from "@/lib/labels";
import type { Delta } from "@/lib/metrics";

const TAG = "inline-flex items-center rounded-[7px] border px-[9px] py-[3px] text-[11.5px] font-semibold";
const OUTLINE = "border-line-strong text-fg-2";
const SOFT = "border-accent-line bg-accent-soft text-accent-2";
const SOLID = "border-transparent bg-accent text-white";

const PLAN_STYLES = { FREE: OUTLINE, PRO: SOFT, ENTERPRISE: SOLID, ADDON: OUTLINE } as const;
const PLAN_TEXT = { ...ITEM_LABELS, ...PLAN_LABELS };

export function PlanBadge({ plan }: { plan: SubscriptionItem | "FREE" }) {
  return <span className={`${TAG} ${PLAN_STYLES[plan]}`}>{PLAN_TEXT[plan]}</span>;
}

const ROLE_STYLES: Record<Role, string> = { OWNER: SOLID, ADMIN: SOFT, MEMBER: OUTLINE, VIEWER: OUTLINE };

export function RoleBadge({ role }: { role: Role }) {
  return <span className={`${TAG} ${ROLE_STYLES[role]}`}>{ROLE_LABELS[role]}</span>;
}

const DOTS: Record<CustomerStatus, string> = {
  ACTIVE: "bg-up shadow-[0_0_0_3px_var(--up-soft)]", TRIALING: "bg-amber", INVITED: "bg-fg-3", SUSPENDED: "bg-down",
};

export function StatusDot({ status }: { status: CustomerStatus }) {
  return (
    <span className="inline-flex items-center gap-2 text-fg-2">
      <span className={`size-2 rounded-full ${DOTS[status]}`} />
      {STATUS_LABELS[status]}
    </span>
  );
}

const PILL = "inline-flex items-center gap-1 rounded-full font-semibold";
const PAYMENT_STYLES: Record<PaymentStatus, string> = {
  PAID: "bg-up-soft text-up", REFUNDED: "bg-amber-soft text-amber", FAILED: "bg-down-soft text-down",
};

export function PaymentPill({ status }: { status: PaymentStatus }) {
  return <span className={`${PILL} px-[9px] py-[3px] text-[11.5px] ${PAYMENT_STYLES[status]}`}>{PAYMENT_LABELS[status]}</span>;
}

/** `lowerIsBetter` turns a falling number green, for example churn. */
export function DeltaPill({ delta, lowerIsBetter = false }: { delta: Delta; lowerIsBetter?: boolean }) {
  if (!delta) return <span className={`${PILL} bg-card-2 px-2 py-[3px] text-xs text-fg-3`} title="No earlier data to compare with">—</span>;
  const good = delta.up !== lowerIsBetter;
  return (
    <span className={`${PILL} px-2 py-[3px] text-xs ${good ? "bg-up-soft text-up" : "bg-down-soft text-down"}`}>
      <svg width="9" height="9" viewBox="0 0 10 10" fill="currentColor" aria-hidden className={delta.up ? "" : "rotate-180"}>
        <path d="M5 1.4 L8.8 8.2 L1.2 8.2 Z" />
      </svg>
      <span className="sr-only">{delta.up ? "Up" : "Down"}</span>
      {delta.text}
    </span>
  );
}

export function DemoTag() {
  return <span className="rounded-full bg-amber-soft px-2 py-0.5 text-[11px] font-semibold text-amber">Demo</span>;
}
