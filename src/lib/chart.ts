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
    const numbers = [
      from.x + (to.x - before.x) / 6, from.y + (to.y - before.y) / 6,
      to.x - (after.x - from.x) / 6, to.y - (after.y - from.y) / 6,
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

/** Full area chart: line, area, grid lines and x labels. */
export function areaChart(series: ChartPoint[], box: Box) {
  const values = series.map((d) => d.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const spread = high - low || 1;
  const points = place(values, Math.max(0, low - spread * 0.4), high + spread * 0.22, box);
  const line = smoothPath(points);
  const baseY = box.height - box.padBottom;
  return {
    points,
    line,
    area: closeArea(line, points, baseY),
    baseY,
    gridYs: [0, 1, 2, 3].map((k) => box.padTop + (k / 3) * (baseY - box.padTop)),
    ticks: tickIndexes(series.length, box.width < 480 ? 4 : series.length <= 8 ? 8 : 6)
      .map((i) => ({ x: points[i].x, label: series[i].label })),
  };
}
