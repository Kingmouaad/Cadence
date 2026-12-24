import { Sparkline } from "@/components/charts/sparkline";
import { CountUp } from "@/components/motion/count-up";
import { DeltaPill } from "@/components/ui/badges";
import type { Delta } from "@/lib/metrics";

type KpiCardProps = { label: string; value: number; money: boolean; delta: Delta; trend: number[] };

export function KpiCard({ label, value, money, delta, trend }: KpiCardProps) {
  return (
    <div className="@container relative overflow-hidden rounded-2xl border border-line bg-card px-[18px] pt-[18px] pb-4 transition hover:-translate-y-0.5 hover:border-line-strong hover:shadow-panel">
      <h2 className="text-[11px] font-semibold tracking-[.07em] text-fg-3 uppercase">{label}</h2>
      <p className="mt-[13px] text-[29px] leading-none font-semibold tracking-[-.02em]"><CountUp value={value} money={money} /></p>
      <p className="mt-[13px] flex items-center gap-2 text-xs text-fg-3"><DeltaPill delta={delta} />vs prev.</p>
      {/* In a narrow card (four in a row on a small laptop) it shrinks, to leave room for the label. */}
      <div className="absolute top-4 right-4 @max-[250px]:[&>svg]:h-auto @max-[250px]:[&>svg]:w-14">
        <Sparkline values={trend} width={96} height={36} filled tone={delta && !delta.up ? "down" : "accent"} />
      </div>
    </div>
  );
}
