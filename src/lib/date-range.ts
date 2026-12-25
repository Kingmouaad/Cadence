// Pure date-range rules. Days are "YYYY-MM-DD" strings in the workspace's timezone;
// `start`/`end` are the exact instants the database is asked about.

export const RANGE_KEYS = ["7d", "30d", "90d", "custom"] as const;
export type RangeKey = (typeof RANGE_KEYS)[number];

export type DateRange = {
  key: RangeKey;
  /** First and last day, both included. */
  from: string;
  to: string;
  days: number;
  label: string;
  /** Half-open interval: start <= t < end. */
  start: Date;
  end: Date;
  /** The previous period has the same length and ends exactly at `start`. */
  prevStart: Date;
};

export type RangeParams = { range?: string; from?: string; to?: string };

const DAY_MS = 86_400_000;
/** How far back a custom range may start. */
export const MAX_LOOKBACK_DAYS = 365;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function isIsoDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // Rejects impossible dates such as 2026-02-31, which JavaScript would roll over.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function addDays(day: string, amount: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + amount * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/** "Jul 15" */
export function shortDay(day: string): string {
  const [, month, date] = day.split("-").map(Number);
  return `${MONTHS[month - 1]} ${date}`;
}

/** "Jul 15, 2026" */
export function longDay(day: string): string {
  return `${shortDay(day)}, ${day.slice(0, 4)}`;
}

/** The calendar day an instant falls on in a timezone. */
export function dayIn(timezone: string, instant: Date): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(instant);
}

function offsetMs(timezone: string, instant: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone, hourCycle: "h23",
    year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second")) - instant.getTime();
}

/** The instant midnight happens in a timezone. Checked twice so clock changes are handled. */
export function startOfDay(timezone: string, day: string): Date {
  const utc = Date.parse(`${day}T00:00:00Z`);
  const guess = utc - offsetMs(timezone, new Date(utc));
  return new Date(utc - offsetMs(timezone, new Date(guess)));
}

// A Map, not an object: `range=constructor` in a URL must not find Object.prototype.constructor.
const PRESETS = new Map<string | undefined, { key: RangeKey; days: number; label: string }>([
  ["7d", { key: "7d", days: 7, label: "Last 7 days" }],
  ["30d", { key: "30d", days: 30, label: "Last 30 days" }],
  ["90d", { key: "90d", days: 90, label: "Last 90 days" }],
]);

/** Turns untrusted URL parameters into a safe range. Anything invalid falls back to 30 days. */
export function resolveRange(params: RangeParams, timezone: string, now: Date): DateRange {
  const today = dayIn(timezone, now);
  let key: RangeKey = "30d";
  let from = addDays(today, -29);
  let to = today;
  let label = "Last 30 days";

  const preset = PRESETS.get(params.range);
  if (preset) {
    key = preset.key;
    from = addDays(today, 1 - preset.days);
    label = preset.label;
  } else if (
    params.range === "custom" && isIsoDay(params.from) && isIsoDay(params.to) &&
    params.from <= params.to && params.to <= today && params.from >= addDays(today, -MAX_LOOKBACK_DAYS)
  ) {
    key = "custom";
    from = params.from;
    to = params.to;
    label = `${longDay(from)} – ${longDay(to)}`;
  }

  const days = daysBetween(from, to) + 1;
  return {
    key, from, to, days, label,
    start: startOfDay(timezone, from),
    end: startOfDay(timezone, addDays(to, 1)),
    prevStart: startOfDay(timezone, addDays(from, -days)),
  };
}

/** Query string that keeps the chosen range while moving between screens. */
export function rangeQuery(params: RangeParams): string {
  if (!params.range) return "";
  const query = new URLSearchParams({ range: params.range });
  if (params.range === "custom") {
    if (params.from) query.set("from", params.from);
    if (params.to) query.set("to", params.to);
  }
  return `?${query}`;
}

/** One day of a chart. */
export type DayValue = { day: string; label: string; value: number };

/** Adds the days a GROUP BY leaves out, so a quiet day is drawn as zero instead of being skipped. */
export function fillDays(from: string, days: number, rows: { day: string; value: number }[]): DayValue[] {
  const byDay = new Map(rows.map((row) => [row.day, row.value]));
  return Array.from({ length: days }, (_, i) => {
    const day = addDays(from, i);
    return { day, label: shortDay(day), value: byDay.get(day) ?? 0 };
  });
}

/** `count` instants spread evenly over an interval, ending exactly at `end`. */
export function spreadInstants(start: Date, end: Date, count: number): Date[] {
  const step = (end.getTime() - start.getTime()) / (count - 1);
  return Array.from({ length: count }, (_, i) => new Date(start.getTime() + step * i));
}

/** The first day of this month and the `count - 1` months before it, oldest first. */
export function recentMonths(today: string, count: number): string[] {
  const [year, month] = today.split("-").map(Number);
  return Array.from({ length: count }, (_, i) =>
    new Date(Date.UTC(year, month - count + i, 1)).toISOString().slice(0, 10));
}

/** Next.js gives repeated URL parameters as arrays. Only single text values count. */
export function rangeParams(params: Record<string, string | string[] | undefined>): RangeParams {
  const text = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);
  return { range: text(params.range), from: text(params.from), to: text(params.to) };
}
