import { describe, expect, it } from "vitest";
import { areaChart, niceTicks, smoothPath } from "@/lib/chart";
import { fillDays } from "@/lib/date-range";
import { insights, rhythm, weekdayOf, weeklyBeats } from "@/lib/rhythm";

// Three full weeks from Monday Jun 1 2026: 10 signups on Wednesdays, 4 on other days. Today is Jun 22, unfinished.
const TODAY = "2026-06-22";
const series = fillDays("2026-06-01", 22, []).map((d) => ({ ...d, value: d.day === TODAY ? 1 : weekdayOf(d.day) === 2 ? 10 : 4 }));

describe("rhythm", () => {
  it("knows Monday from Sunday", () => {
    expect([weekdayOf("2026-06-01"), weekdayOf("2026-06-07")]).toEqual([0, 6]);
  });
  it("leaves today out of every average", () => {
    const { tempo, week, best, lately } = rhythm(series, TODAY);
    expect(tempo).toBeCloseTo(34 / 7);
    expect(week).toEqual([4, 4, 10, 4, 4, 4, 4]);
    expect(best?.day).toBe("2026-06-03");
    expect(lately).toEqual({ last: 34 / 7, before: 34 / 7 });
  });
  it("says only what the numbers support", () => {
    expect(insights(rhythm(series, TODAY), { from: 10000, to: 25000 }).map((i) => i.lead))
      .toEqual(["Wednesday is the strongest beat", "The tempo is steady", "MRR grew by $150"]);
    // One week is too short to talk about weekdays; a flat or empty period has no strongest day.
    expect(insights(rhythm(series.slice(0, 7), TODAY), { from: 1, to: 1 }).map((i) => i.lead)).toEqual(["Jun 3 was the loudest day"]);
    expect(insights(rhythm(series.map((d) => ({ ...d, value: 0 })), TODAY), { from: 0, to: 0 })).toEqual([]);
    expect(rhythm(series.slice(-1), TODAY).tempo).toBeNull();
  });
  it("calls a small wobble steady and a real change by its name", () => {
    const lead = (last: number, before: number) => insights({ tempo: null, week: null, best: null, lately: { last, before } }, { from: 0, to: 0 })[0].lead;
    expect([lead(103, 100), lead(120, 100), lead(80, 100)]).toEqual(["The tempo is steady", "The tempo is picking up", "The tempo is slowing down"]);
  });
  it("folds long ranges into weeks without today", () => {
    expect(weeklyBeats(series, TODAY).map((w) => w.value)).toEqual([34 / 7, 34 / 7, 34 / 7]);
    expect(weeklyBeats(series.slice(0, 9), TODAY).map((w) => w.label)).toEqual(["Jun 1 – Jun 2", "Jun 3 – Jun 9"]);
  });
});

describe("chart axis", () => {
  it("starts at zero with round steps that cover the maximum", () => {
    expect(niceTicks(13)).toEqual([0, 5, 10, 15]);
    expect(niceTicks(0)).toEqual([0, 1]);
    expect(niceTicks(2)).toEqual([0, 1, 2]);
    expect(niceTicks(5584500, 100)).toEqual([0, 2000000, 4000000, 6000000]);
  });
  it("draws an unfinished last point apart from the solid line", () => {
    const box = { width: 300, height: 200, padX: 0, padTop: 0, padBottom: 0 };
    const chart = areaChart([4, 6, 1].map((value) => ({ label: "x", value })), box, { openEnded: true });
    expect(chart.line).toContain("150.00");
    expect(chart.line).not.toContain("300.00");
    expect(chart.tail).toMatch(/300\.00 \d+\.\d+$/);
  });
  it("never curves past a value", () => {
    const ys = smoothPath([{ x: 0, y: 0 }, { x: 1, y: 100 }, { x: 2, y: 100 }, { x: 3, y: 0 }]).match(/-?\d+\.\d+/g)!.map(Number).filter((_, i) => i % 2);
    expect(Math.max(...ys)).toBe(100);
  });
});
