import { describe, expect, it } from "vitest";
import { dayIn, fillDays, isIsoDay, recentMonths, resolveRange, startOfDay } from "@/lib/date-range";

const NOW = new Date("2026-07-15T02:30:00Z"); // Still July 14 in New York.
const NY = "America/New_York";

describe("resolveRange", () => {
  it("counts days in the workspace timezone, not in UTC", () => {
    const range = resolveRange({ range: "7d" }, NY, NOW);
    expect([range.from, range.to, range.days]).toEqual(["2026-07-08", "2026-07-14", 7]);
    expect(range.start.toISOString()).toBe("2026-07-08T04:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-07-15T04:00:00.000Z");
  });

  it("puts the previous period directly before, with the same length", () => {
    const range = resolveRange({ range: "custom", from: "2026-07-01", to: "2026-07-10" }, "UTC", NOW);
    expect(range.days).toBe(10);
    expect(range.prevStart.toISOString()).toBe("2026-06-21T00:00:00.000Z");
  });

  it.each([
    { range: "constructor" },
    { range: "custom" },
    { range: "custom", from: "2026-07-10", to: "2026-07-01" },
    { range: "custom", from: "2026-07-01", to: "2027-01-01" },
    { range: "custom", from: "1990-01-01", to: "2026-07-01" },
    { range: "custom", from: "2026-02-31", to: "2026-03-05" },
  ])("falls back to 30 days for bad input %o", (params) => {
    expect(resolveRange(params, "UTC", NOW)).toMatchObject({ key: "30d", days: 30 });
  });
});

it("finds midnight on days when the clock changes", () => {
  expect(startOfDay(NY, "2026-03-08").toISOString()).toBe("2026-03-08T05:00:00.000Z");
  expect(startOfDay(NY, "2026-03-09").toISOString()).toBe("2026-03-09T04:00:00.000Z");
  expect(startOfDay("Asia/Tokyo", "2026-01-01").toISOString()).toBe("2025-12-31T15:00:00.000Z");
  expect(dayIn(NY, startOfDay(NY, "2026-11-01"))).toBe("2026-11-01");
});

it("accepts only real calendar days", () => {
  expect(isIsoDay("2028-02-29")).toBe(true);
  expect(isIsoDay("2026-02-29")).toBe(false);
  expect(isIsoDay("2026-7-1")).toBe(false);
});

it("draws quiet days as zero", () => {
  expect(fillDays("2026-01-31", 3, [{ day: "2026-02-01", value: 4 }])).toEqual([
    { day: "2026-01-31", label: "Jan 31", value: 0 }, { day: "2026-02-01", label: "Feb 1", value: 4 }, { day: "2026-02-02", label: "Feb 2", value: 0 },
  ]);
});

it("lists months across a new year", () => {
  expect(recentMonths("2026-02-10", 3)).toEqual(["2025-12-01", "2026-01-01", "2026-02-01"]);
});
