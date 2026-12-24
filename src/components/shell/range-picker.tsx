"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { INPUT } from "@/components/ui/field";
import { Popover } from "@/components/ui/popover";
import { addDays, MAX_LOOKBACK_DAYS, RANGE_KEYS, type RangeParams, rangeParams, rangeQuery } from "@/lib/date-range";
import { isActive, MAIN_NAV } from "./navigation";

const LABELS = { "7d": "7D", "30d": "30D", "90d": "90D", custom: "Custom" } as const;

/** The range lives in the URL: it survives a refresh, can be shared, and the server reads it directly. */
export function RangePicker({ today }: { today: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = rangeParams(Object.fromEntries(useSearchParams()));
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!MAIN_NAV.some((item) => item.usesRange && isActive(pathname, item.href))) return null;

  const current = RANGE_KEYS.find((key) => key === params.range) ?? "30d";
  const go = (next: RangeParams) => {
    setOpen(false);
    startTransition(() => router.push(`${pathname}${rangeQuery(next)}`, { scroll: false }));
  };
  const segment = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors ${active ? "bg-card-2 text-fg shadow-[0_1px_2px_rgb(0_0_0/.28)]" : "text-fg-2 hover:text-fg"}`;

  function applyCustom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const [from, to] = [String(form.get("from")), String(form.get("to"))].sort();
    go({ range: "custom", from, to });
  }

  return (
    <div role="group" aria-label="Date range" aria-busy={pending} className={`flex items-center gap-0.5 rounded-[11px] border border-line bg-bg p-[3px] transition-opacity ${pending ? "opacity-60" : ""}`}>
      {RANGE_KEYS.filter((key) => key !== "custom").map((key) => (
        <button key={key} type="button" aria-pressed={current === key} onClick={() => go({ range: key })} className={segment(current === key)}>{LABELS[key]}</button>
      ))}
      <Popover open={open} onOpenChange={setOpen} label="Custom range" button={LABELS.custom} buttonClassName={segment(current === "custom")} panelClassName="right-0 w-[264px] p-3.5">
        <form onSubmit={applyCustom} className="flex flex-col gap-[11px]">
          {(["from", "to"] as const).map((name) => (
            <label key={name} className="flex flex-col gap-[5px] text-[10.5px] font-semibold tracking-[.06em] text-fg-3 uppercase">
              {name}
              <input
                type="date" name={name} required className={INPUT} max={today} min={addDays(today, -MAX_LOOKBACK_DAYS)}
                defaultValue={params[name] ?? (name === "to" ? today : addDays(today, -13))}
              />
            </label>
          ))}
          <Button type="submit" variant="primary">Apply range</Button>
        </form>
      </Popover>
    </div>
  );
}
