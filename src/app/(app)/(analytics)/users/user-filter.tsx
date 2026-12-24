"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icons";
import { Popover } from "@/components/ui/popover";
import type { CustomerQuery } from "@/lib/customer-query";
import { PLAN_LABELS, STATUS_LABELS } from "@/lib/labels";

const PLANS = { all: "All plans", ...PLAN_LABELS };
const STATUSES = { all: "All statuses", ...STATUS_LABELS };

type UserFilterProps = Pick<CustomerQuery, "plan" | "status"> & { onChange: (change: Partial<CustomerQuery>) => void };

export function UserFilter({ plan, status, onChange }: UserFilterProps) {
  const [open, setOpen] = useState(false);
  const active = plan !== "all" || status !== "all";
  return (
    <Popover
      open={open} onOpenChange={setOpen} label={active ? "Filter, active" : "Filter"}
      buttonClassName="flex items-center gap-[7px] rounded-[9px] border border-line bg-bg px-3 py-2 text-[13px] text-fg-2 hover:border-line-strong hover:text-fg"
      panelClassName="right-0 w-[196px] p-[7px] sm:right-auto sm:left-0"
      button={<><Icon name="filter" size={15} />Filter{active && <span className="size-1.5 rounded-full bg-accent" />}</>}
    >
      <Options title="Plan" options={PLANS} value={plan} onSelect={(value) => onChange({ plan: value })} />
      <div className="mx-1 my-1.5 h-px bg-line" />
      <Options title="Status" options={STATUSES} value={status} onSelect={(value) => onChange({ status: value })} />
    </Popover>
  );
}

type OptionsProps<K extends string> = { title: string; options: Record<K, string>; value: K; onSelect: (value: K) => void };

function Options<K extends string>({ title, options, value, onSelect }: OptionsProps<K>) {
  return (
    <div role="group" aria-label={title}>
      <p className="px-2 pt-1.5 pb-1 text-[10px] font-semibold tracking-[.06em] text-fg-3 uppercase">{title}</p>
      {(Object.keys(options) as K[]).map((key) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onSelect(key)} className={`flex w-full items-center justify-between rounded-lg p-2 text-[13px] hover:bg-card-2 ${key === value ? "font-semibold text-fg" : "font-medium text-fg-2"}`}>
          {options[key]}
          {key === value && <Icon name="check" size={14} className="text-accent-2" />}
        </button>
      ))}
    </div>
  );
}
