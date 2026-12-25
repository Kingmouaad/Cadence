// Pure numbers-to-meaning rules shared by every dashboard card.

export type Delta = { text: string; up: boolean } | null;

/** Percentage change against the previous period. null when there is nothing to compare with. */
export function percentDelta(current: number, previous: number): Delta {
  if (previous === 0) return null;
  const change = ((current - previous) / previous) * 100;
  // Against an almost empty period the exact number says nothing.
  return { text: change > 999 ? ">999%" : `${Math.abs(change).toFixed(1)}%`, up: change >= 0 };
}

/** Plain difference, for counts so small that a percentage would shout: 11 against 1 is "10", not "1000%". */
export function countDelta(current: number, previous: number): Delta {
  return { text: String(Math.abs(current - previous)), up: current >= previous };
}

/** Change between two percentages, in percentage points. */
export function pointDelta(current: number, previous: number): Delta {
  const change = current - previous;
  return { text: `${Math.abs(change).toFixed(1)}pt`, up: change >= 0 };
}

export function percentOf(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

/** Whole percentages that always add up to 100 (largest remainder method). */
export function shares(values: number[]): number[] {
  const total = values.reduce((sum, v) => sum + v, 0);
  if (total === 0) return values.map(() => 0);
  const exact = values.map((v) => (v / total) * 100);
  const result = exact.map(Math.floor);
  const missing = 100 - result.reduce((sum, v) => sum + v, 0);
  exact
    .map((v, index) => ({ index, rest: v - Math.floor(v) }))
    .sort((a, b) => b.rest - a.rest)
    .slice(0, missing)
    .forEach(({ index }) => result[index]++);
  return result;
}

/** Customers who left during a period, as a percentage of those paying when it began. */
export function churnRate(lost: number, payingAtStart: number): number {
  return payingAtStart === 0 ? 0 : (lost / payingAtStart) * 100;
}

/** Lifetime value in cents: monthly revenue per customer divided by monthly churn. null if nobody left. */
export function lifetimeValueCents(arpuCents: number, periodChurnPercent: number, days: number): number | null {
  const monthlyChurn = (periodChurnPercent / 100) * (30 / days);
  return monthlyChurn === 0 ? null : Math.round(arpuCents / monthlyChurn);
}
