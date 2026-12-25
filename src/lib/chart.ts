// Pure chart geometry: numbers in, SVG path strings out. No React here.

export type Point = { x: number; y: number };
export type ChartPoint = { label: string; value: number };

/** A smooth line through every point (Catmull-Rom converted to Bézier curves). */
export function smoothPath(points: Point[]): string {
  if (points.length === 0) return "";
  const path = [`M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`];
  for (let i = 0; i < points.length - 1; i++) {
    const before = points[i - 1] ?? points[i];
    const from = points[i];
    const to = points[i + 1];
    const after = points[i + 2] ?? to;
    // Kept between its two points, so the curve never bulges past a real value (or below zero).
    const inside = (y: number) => Math.min(Math.max(from.y, to.y), Math.max(Math.min(from.y, to.y), y));
    const numbers = [
      from.x + (to.x - before.x) / 6, inside(from.y + (to.y - before.y) / 6),
      to.x - (after.x - from.x) / 6, inside(to.y - (after.y - from.y) / 6),
      to.x, to.y,
    ];
    path.push(`C ${numbers.map((n) => n.toFixed(2)).join(" ")}`);
  }
  return path.join(" ");
}

type Box = { width: number; height: number; padX: number; padTop: number; padBottom: number };

function closeArea(line: string, points: Point[], baseY: number): string {
  if (points.length === 0) return "";
  return `${line} L ${points[points.length - 1].x.toFixed(2)} ${baseY} L ${points[0].x.toFixed(2)} ${baseY} Z`;
}

function place(values: number[], min: number, max: number, box: Box): Point[] {
  const plotWidth = box.width - box.padX * 2;
  const plotHeight = box.height - box.padTop - box.padBottom;
  const span = max - min || 1;
  return values.map((value, i) => ({
    x: box.padX + (values.length === 1 ? 0.5 : i / (values.length - 1)) * plotWidth,
    y: box.padTop + (1 - (value - min) / span) * plotHeight,
  }));
}

/** Small trend line that fills its whole box. */
export function sparkline(values: number[], box: Box) {
  const points = place(values, Math.min(...values), Math.max(...values), box);
  const line = smoothPath(points);
  return { line, area: closeArea(line, points, box.height), end: points[points.length - 1] };
}

/** Which indexes get a label: evenly spread, first and last always included. */
export function tickIndexes(length: number, maxTicks: number): number[] {
  const count = Math.min(length, maxTicks);
  if (count <= 1) return length ? [0] : [];
  return [...new Set(Array.from({ length: count }, (_, i) => Math.round((i / (count - 1)) * (length - 1))))];
}

/** Round axis values from zero up to at least `max`: 13 -> 0, 5, 10, 15. `minStep` stops "2.5 people". */
export function niceTicks(max: number, minStep = 1): number[] {
  const rough = Math.max(max / 3, minStep);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(minStep, [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough) ?? rough);
  return Array.from({ length: Math.max(1, Math.ceil(max / step)) + 1 }, (_, i) => i * step);
}

type AreaOptions = {
  minStep?: number;
  /** The last point is not finished yet: it is joined with `tail` instead of the solid line. */
  openEnded?: boolean;
};

/** Full area chart: line, area, grid lines with values, and x labels. The y axis always starts at zero. */
export function areaChart(series: ChartPoint[], box: Box, { minStep, openEnded = false }: AreaOptions = {}) {
  const values = series.map((d) => d.value);
  const yTicks = niceTicks(Math.max(...values), minStep);
  const top = yTicks[yTicks.length - 1];
  const points = place(values, 0, top, box);
  const open = openEnded && points.length > 1;
  const solid = open ? points.slice(0, -1) : points;
  const line = smoothPath(solid);
  const baseY = box.height - box.padBottom;
  return {
    points,
    line,
    tail: open ? smoothPath(points.slice(-2)) : "",
    area: closeArea(line, solid, baseY),
    baseY,
    grid: yTicks.map((value) => ({ value, y: baseY - (value / top) * (baseY - box.padTop) })),
    ticks: tickIndexes(series.length, box.width < 480 ? 4 : series.length <= 8 ? 8 : 6)
      .map((i) => ({ x: points[i].x, label: series[i].label })),
  };
}
