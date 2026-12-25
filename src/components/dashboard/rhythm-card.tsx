import { BeatStrip } from "@/components/charts/beat-strip";
import { DeltaPill } from "@/components/ui/badges";
import type { DayValue } from "@/lib/date-range";
import { formatInt } from "@/lib/format";
import { percentDelta } from "@/lib/metrics";
import { insights, oneDecimal, rhythm, WEEKDAYS } from "@/lib/rhythm";

type RhythmCardProps = {
  hint: string; today: string; series: DayValue[]; total: number;
  /** Average signups per day in the period before this one. */
  tempoBefore: number;
  mrr: { from: number; to: number };
};

const LABEL = "text-[11px] font-semibold tracking-[.07em] text-fg-3 uppercase";

/** The signature of the overview: how fast the business beats, its weekly shape, and what that means in words. */
export function RhythmCard({ hint, today, series, total, tempoBefore, mrr }: RhythmCardProps) {
  const beat = rhythm(series, today);
  const notes = insights(beat, mrr);
  return (
    <section aria-label="Signup rhythm" className="relative overflow-hidden rounded-2xl border border-line bg-card">
      <div aria-hidden className="absolute -top-40 -left-40 size-[420px] rounded-full bg-[radial-gradient(circle,var(--accent-soft),transparent_70%)]" />
      <div className="relative grid gap-x-9 gap-y-6 p-5 sm:p-6 lap:grid-cols-[232px_minmax(0,1fr)]">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 lap:flex-col lap:items-stretch">
          <div>
            <h2 className={LABEL}>Signup tempo</h2>
            <p className="mt-3 flex items-baseline gap-2">
              <span className="text-[52px] leading-none font-semibold tracking-[-.04em]">{beat.tempo === null ? "—" : oneDecimal(beat.tempo)}</span>
              <span className="text-[13px] text-fg-2">a day</span>
            </p>
            <p className="mt-3 flex items-center gap-2 text-xs text-fg-3"><DeltaPill delta={beat.tempo === null ? null : percentDelta(beat.tempo, tempoBefore)} />vs previous period</p>
          </div>
          {beat.week && <WeekShape week={beat.week} />}
        </div>
        <div className="min-w-0">
          <p className="mb-3 flex justify-between gap-3 text-[12.5px] text-fg-3"><span>{hint}</span><span><strong className="font-semibold text-fg">{formatInt(total)}</strong> signups</span></p>
          <BeatStrip series={series} today={today} tempo={beat.tempo} best={beat.best?.day} unit={["signup", "signups"]} />
        </div>
      </div>
      {notes.length > 0 && (
        <ul className="relative grid border-t border-line lap:auto-cols-fr lap:grid-flow-col">
          {notes.map(({ lead, detail }) => (
            <li key={lead} className="border-b border-line px-5 py-3.5 last:border-0 sm:px-6 lap:border-r lap:border-b-0">
              <p className="text-[13.5px] font-semibold">{lead}</p>
              <p className="mt-0.5 text-[12.5px] text-fg-2">{detail}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Seven small columns: the average of each weekday. The strongest one carries the amber beat, like the logo. */
function WeekShape({ week }: { week: number[] }) {
  const max = Math.max(...week, 1);
  const strongest = week.indexOf(Math.max(...week));
  return (
    <div className="w-full max-w-[260px]">
      <h3 className={LABEL}>Average week</h3>
      <ul className="mt-3 grid grid-cols-7 gap-1.5 text-center text-[11px]">
        {week.map((value, i) => (
          <li key={WEEKDAYS[i]}>
            <span aria-hidden className="flex h-12 items-end justify-center">
              <span className={`w-2.5 rounded-full ${i === strongest ? "bg-(--beat)" : i > 4 ? "bg-(--weekend)" : "bg-accent"}`} style={{ height: `max(4px, ${(value / max) * 100}%)` }} />
            </span>
            <span className="sr-only">{WEEKDAYS[i]}: </span>
            <span className={`mt-1.5 block ${i === strongest ? "font-semibold text-fg" : "text-fg-2"}`}>{oneDecimal(value)}</span>
            <span aria-hidden className="block text-fg-3">{WEEKDAYS[i][0]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
