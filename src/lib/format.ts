export function formatInt(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

/** Whole dollars from cents: 9248000 -> "$92,480" */
export function formatMoney(cents: number): string {
  return `$${formatInt(cents / 100)}`;
}

/** Dollars and cents: 2964 -> "$29.64" */
export function formatMoneyExact(cents: number): string {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

/** 111000000 -> "$1.11M" */
export function formatMoneyCompact(cents: number): string {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 2,
    // Said out loud, because Node and browsers have different defaults, and server and browser must print the same text.
    minimumFractionDigits: 0,
  });
}

/** Seconds as "2:47" */
export function formatClock(seconds: number): string {
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** Seconds as "4m 12s" */
export function formatDuration(seconds: number): string {
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}m ${whole % 60}s`;
}

export function formatRelative(date: Date, now: Date): string {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return plural(hours, "hour");
  const days = Math.floor(hours / 24);
  if (days < 7) return plural(days, "day");
  if (days < 30) return plural(Math.floor(days / 7), "week");
  if (days < 365) return plural(Math.floor(days / 30), "month");
  return plural(Math.floor(days / 365), "year");
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return ((parts[0]?.[0] ?? "") + last).toUpperCase();
}
