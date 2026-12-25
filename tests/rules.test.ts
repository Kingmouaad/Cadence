import { describe, expect, it } from "vitest";
import { areaChart, tickIndexes } from "@/lib/chart";
import { csvCell, toCsv } from "@/lib/csv";
import { customerQuerySchema, customerQueryString, nextSort, pageTokens } from "@/lib/customer-query";
import { formatMoneyCompact } from "@/lib/format";
import { countDelta, lifetimeValueCents, percentDelta, shares } from "@/lib/metrics";
import { can } from "@/lib/permissions";
import { avatarSchema, safeNextPath } from "@/lib/validation";
import { generateSampleData } from "@/lib/sample-data";

describe("CSV export", () => {
  it.each(["=1+1", "+1", "-1", "@SUM(A1)", "\t=1", "  =1"])("disarms the formula %j", (value) => {
    expect(csvCell(value)).toBe(`'${value}`);
  });
  it("quotes cells that would break the file", () => {
    expect(csvCell('=HYPERLINK("http://x","y")')).toBe(`"'=HYPERLINK(""http://x"",""y"")"`);
    expect(toCsv([["Name", "Note"], ["Ava", "a,b"]])).toBe('Name,Note\r\nAva,"a,b"');
  });
});

describe("permissions", () => {
  it("lets viewers change nothing", () => {
    expect(can("VIEWER", "customers:edit")).toBe(false);
    expect(can("VIEWER", "customers:export")).toBe(false);
  });
  it("keeps team, keys and settings for admins", () => {
    expect(can("MEMBER", "customers:edit")).toBe(true);
    expect(can("MEMBER", "apiKeys:manage")).toBe(false);
    expect(can("ADMIN", "members:manage")).toBe(true);
  });
  it("keeps deleting and transferring for the owner", () => {
    expect(can("ADMIN", "workspace:delete")).toBe(false);
    expect(can("OWNER", "workspace:transfer")).toBe(true);
  });
});

describe("metrics", () => {
  it("compares with the previous period", () => {
    expect(percentDelta(110, 100)).toEqual({ text: "10.0%", up: true });
    expect(percentDelta(90, 100)).toEqual({ text: "10.0%", up: false });
    expect(percentDelta(5, 0)).toBeNull();
    expect(percentDelta(5000, 1)).toEqual({ text: ">999%", up: true });
  });
  it("prints short money the same way in Node and in browsers", () => {
    expect([2000000, 67613000].map(formatMoneyCompact)).toEqual(["$20K", "$676.13K"]);
  });
  it("compares small counts by difference", () => {
    expect(countDelta(11, 1)).toEqual({ text: "10", up: true });
    expect(countDelta(0, 3)).toEqual({ text: "3", up: false });
  });
  it("makes shares add up to 100", () => {
    expect(shares([1, 1, 1])).toEqual([34, 33, 33]);
    expect(shares([0, 0])).toEqual([0, 0]);
  });
  it("has no lifetime value when nobody leaves", () => {
    expect(lifetimeValueCents(3000, 10, 30)).toBe(30000);
    expect(lifetimeValueCents(3000, 0, 30)).toBeNull();
  });
});

describe("users table query", () => {
  it("replaces bad URL values with defaults", () => {
    expect(customerQuerySchema.parse({ page: "-4", sort: "password", dir: "x", plan: ["PRO"] }))
      .toEqual({ q: "", plan: "all", status: "all", sort: "signup", dir: "desc", page: 1 });
  });
  it("keeps defaults out of the URL", () => {
    expect(customerQueryString(customerQuerySchema.parse({ q: "a b", page: "2" }))).toBe("?q=a+b&page=2");
  });
  it("flips the active column", () => {
    expect(nextSort({ sort: "name", dir: "asc" }, "name")).toEqual({ sort: "name", dir: "desc" });
    expect(nextSort({ sort: "name", dir: "desc" }, "email")).toEqual({ sort: "email", dir: "asc" });
  });
  it("shortens long page lists", () => {
    expect(pageTokens(5, 12)).toEqual([1, "gap", 4, 5, 6, "gap", 12]);
    expect(pageTokens(1, 3)).toEqual([1, 2, 3]);
  });
});

describe("untrusted text", () => {
  it.each(["//evil.example", "/\\evil.example", "https://evil.example", undefined, ["/a"]])("does not redirect to %j", (value) => {
    expect(safeNextPath(value)).toBe("/overview");
  });
  it("accepts only real image data as an avatar", () => {
    expect(safeNextPath("/invite/abc")).toBe("/invite/abc");
    expect(avatarSchema.safeParse("data:image/jpeg;base64,/9j/4AAQ").success).toBe(true);
    expect(avatarSchema.safeParse("data:image/svg+xml;base64,PHN2Zz4=").success).toBe(false);
    expect(avatarSchema.safeParse('data:image/png;base64,iVBORw0KGgo");}').success).toBe(false);
  });
});

describe("chart geometry", () => {
  it("survives flat, single and empty-looking series", () => {
    for (const values of [[0, 0, 0], [7]]) {
      const { line, area } = areaChart(values.map((value) => ({ label: "x", value })), { width: 300, height: 200, padX: 14, padTop: 16, padBottom: 30 });
      expect(line + area).not.toMatch(/NaN|Infinity/);
    }
  });
  it("always labels the first and last day", () => {
    expect(tickIndexes(30, 6)).toEqual([0, 6, 12, 17, 23, 29]);
  });
});

it("generates the same sample data every time, never in the future", () => {
  const now = new Date("2026-07-15T12:00:00Z");
  const strip = () => generateSampleData(now, "UTC").customers.map(({ name, email, plan, signedUpAt }) => ({ name, email, plan, signedUpAt }));
  const data = generateSampleData(now, "UTC");
  expect(strip()).toEqual(strip());
  expect([...data.visits.map((v) => v.startedAt), ...data.pageViews.map((p) => p.viewedAt), ...data.activities.map((a) => a.createdAt)].every((d) => d <= now)).toBe(true);
}, 30_000); // Three full sets of made-up traffic: slow when the computer is busy.
