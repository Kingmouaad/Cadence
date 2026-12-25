import { CountUp } from "@/components/motion/count-up";
import { DeltaPill } from "@/components/ui/badges";
import { Card, CardTitle } from "@/components/ui/card";
import type { ChartPoint } from "@/lib/chart";
import type { Delta } from "@/lib/metrics";
import { LineChart } from "./line-chart";

type TrendCardProps = { title: string; hint: string; total: number; delta: Delta; series: ChartPoint[]; money?: boolean; openEnded?: boolean };

/** Title, total, change and an area chart: used for sessions and MRR. */
export function TrendCard({ title, hint, total, delta, series, money = false, openEnded }: TrendCardProps) {
  return (
    <Card className="px-5 pt-5 pb-3.5 sm:px-[22px]">
      <div className="flex items-start justify-between gap-4">
        <CardTitle title={title} hint={hint} />
        <div className="text-right">
          <div className="mb-1.5 text-[22px] leading-tight font-semibold tracking-[-.02em]"><CountUp value={total} money={money} /></div>
          <DeltaPill delta={delta} />
        </div>
      </div>
      <LineChart label={title} series={series} money={money} openEnded={openEnded} />
    </Card>
  );
}
