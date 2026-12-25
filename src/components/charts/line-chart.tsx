"use client";

import { useId } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/components/motion/gsap";
import { areaChart, type ChartPoint } from "@/lib/chart";
import { formatInt, formatMoney, formatMoneyCompact } from "@/lib/format";
import { ChartTooltip } from "./chart-tooltip";
import { useChartCursor } from "./use-chart-cursor";

const PAD = { padX: 14, padTop: 20, padBottom: 30 };

type LineChartProps = {
  label: string; series: ChartPoint[]; money?: boolean;
  /** The last point is today, which is not over: it is drawn as a dotted line. */
  openEnded?: boolean;
};

export function LineChart({ label, series, money = false, openEnded = false }: LineChartProps) {
  const gradient = useId();
  const last = series.length - 1;
  const { root, width, index, keys, pointer } = useChartCursor(() => series.length, (x, w) => Math.round(((x - PAD.padX) / (w - PAD.padX * 2)) * last));

  const height = Math.min(300, Math.max(210, width * 0.385));
  // Money is in cents, so the smallest step of the axis is one dollar.
  const chart = areaChart(series, { width, height, ...PAD }, { minStep: money ? 100 : 1, openEnded });
  const format = money ? formatMoney : formatInt;
  const name = (i: number) => (openEnded && i === last ? `${series[i].label}, so far` : series[i].label);

  // Draw the line again whenever the data (not the width) changes.
  const dataKey = series.map((point) => point.value).join();
  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.fromTo("[data-line]", { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut", clearProps: "all" });
      gsap.from("[data-area]", { opacity: 0, duration: 0.8, delay: 0.4, clearProps: "opacity" });
    });
  }, { dependencies: [dataKey], scope: root, revertOnUpdate: true });

  const at = index === null ? null : chart.points[index];
  return (
    <div
      ref={root}
      className="mt-3"
      role="slider"
      tabIndex={0}
      aria-label={`${label}. Use the arrow keys to read each point.`}
      aria-valuemin={0}
      aria-valuemax={last}
      aria-valuenow={index ?? last}
      aria-valuetext={`${name(index ?? last)}: ${format(series[index ?? last].value)}`}
      {...keys}
    >
      <svg viewBox={`0 0 ${width} ${height}`} className="block h-auto w-full touch-pan-y cursor-crosshair" aria-hidden {...pointer}>
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity=".32" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {chart.grid.map(({ y }) => <line key={y} x1={PAD.padX} x2={width - PAD.padX} y1={y} y2={y} stroke="var(--border)" />)}
        <path data-area d={chart.area} fill={`url(#${gradient})`} />
        <path data-line d={chart.line} pathLength={1} fill="none" stroke="var(--accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        {chart.tail && <path data-area d={chart.tail} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 6" />}
        {/* Values sit on their line. The outline in the card colour keeps them readable over the curve. */}
        {chart.grid.slice(1).map(({ y, value }) => (
          <text key={y} x={PAD.padX} y={y - 5} fill="var(--text-3)" fontSize="11" stroke="var(--card)" strokeWidth="4" paintOrder="stroke">{money ? formatMoneyCompact(value) : formatInt(value)}</text>
        ))}
        {chart.ticks.map((tick, i) => (
          <text key={tick.x} x={tick.x} y={height - 6} fill="var(--text-3)" fontSize="11" textAnchor={i === 0 ? "start" : i === chart.ticks.length - 1 ? "end" : "middle"}>{tick.label}</text>
        ))}
        {index !== null && at && (
          <g pointerEvents="none">
            <line x1={at.x} x2={at.x} y1={PAD.padTop} y2={chart.baseY} stroke="var(--border-strong)" strokeDasharray="3 4" />
            <circle cx={at.x} cy={at.y} r="7" fill="var(--accent)" opacity=".18" />
            <circle cx={at.x} cy={at.y} r="4.5" fill="var(--accent)" stroke="var(--card)" strokeWidth="2.5" />
            <ChartTooltip x={at.x} y={at.y} label={name(index)} value={format(series[index].value)} width={width} pad={PAD.padX} top={0} />
          </g>
        )}
      </svg>
    </div>
  );
}
