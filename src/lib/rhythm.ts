import { addDays, shortDay } from "./date-range";
import { formatInt, formatMoney } from "./format";
import type { DayValue } from "./date-range";

// The rhythm of a business: how many signups a normal day brings, and which weekdays carry the beat.
// Today is never counted in an average, because today is not finished.

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

/** 0 is Monday, 6 is Sunday. */
export function weekdayOf(day: string): number {
  return (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
}

const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
export const oneDecimal = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 1 });

export type Rhythm = {
  /** Average per finished day. null when no day is finished yet. */
  tempo: number | null;
  /** Average per weekday, Monday first. null until every weekday has been seen twice. */
  week: number[] | null;
  /** The busiest finished day. null when nothing happened. */
  best: DayValue | null;
  /** Average of the last 7 finished days and of the 7 before them. */
  lately: { last: number; before: number } | null;
};

export function rhythm(series: DayValue[], today: string): Rhythm {
  const done = series.filter((d) => d.day < today);
  if (done.length === 0) return { tempo: null, week: null, best: null, lately: null };
  const values = done.map((d) => d.value);
  const best = done.reduce((top, d) => (d.value > top.value ? d : top));
  const twoWeeks = done.length >= 14;
  return {
    tempo: mean(values),
    week: twoWeeks ? WEEKDAYS.map((_, i) => mean(done.filter((d) => weekdayOf(d.day) === i).map((d) => d.value))) : null,
    best: best.value > 0 ? best : null,
    lately: twoWeeks ? { last: mean(values.slice(-7)), before: mean(values.slice(-14, -7)) } : null,
  };
}

/** Week-to-week changes under this percentage are normal wobble, not news. */
const STEADY = 10;

export type Insight = { lead: string; detail: string };

const change = (value: number, base: number) => Math.round((value / base - 1) * 100);

/** Plain sentences, each one calculated from the numbers on the screen. Says nothing when there is nothing to say. */
export function insights({ tempo, week, best, lately }: Rhythm, mrr: { from: number; to: number }): Insight[] {
  const list: Insight[] = [];
  if (week && tempo) {
    const top = Math.max(...week);
    const above = change(top, tempo);
    if (above > 0) list.push({ lead: `${WEEKDAYS[week.indexOf(top)]} is the strongest beat`, detail: `${oneDecimal(top)} signups on average, ${above}% above a typical day.` });
  }
  if (lately && lately.before > 0) {
    const moved = change(lately.last, lately.before);
    list.push({
      lead: Math.abs(moved) < STEADY ? "The tempo is steady" : moved > 0 ? "The tempo is picking up" : "The tempo is slowing down",
      detail: `${oneDecimal(lately.last)} signups a day in the last 7 full days, ${oneDecimal(lately.before)} in the 7 before.`,
    });
  } else if (best) {
    list.push({ lead: `${shortDay(best.day)} was the loudest day`, detail: `${formatInt(best.value)} ${best.value === 1 ? "signup" : "signups"}, the most in this period.` });
  }
  if (mrr.from !== mrr.to) {
    list.push({
      lead: `MRR ${mrr.to > mrr.from ? "grew" : "fell"} by ${formatMoney(Math.abs(mrr.to - mrr.from))}`,
      detail: `From ${formatMoney(mrr.from)} to ${formatMoney(mrr.to)} in this period.`,
    });
  }
  return list;
}

/** For ranges too long to draw day by day: the daily average of each block of 7 finished days, newest block complete. */
export function weeklyBeats(series: DayValue[], today: string): DayValue[] {
  const done = series.filter((d) => d.day < today);
  const weeks: DayValue[] = [];
  for (let end = done.length; end > 0; end -= 7) {
    const days = done.slice(Math.max(0, end - 7), end);
    weeks.unshift({ day: days[0].day, label: `${shortDay(days[0].day)} – ${shortDay(addDays(days[0].day, days.length - 1))}`, value: mean(days.map((d) => d.value)) });
  }
  return weeks;
}
