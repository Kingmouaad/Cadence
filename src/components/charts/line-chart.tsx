"use client";

import { type KeyboardEvent, type PointerEvent, useEffect, useId, useRef, useState } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/components/motion/gsap";
import { areaChart, type ChartPoint, type Point } from "@/lib/chart";
import { formatInt, formatMoney } from "@/lib/format";

const PAD = { padX: 14, padTop: 16, padBottom: 30 };
const TIP = { width: 120, height: 46 };

type LineChartProps = { label: string; series: ChartPoint[]; money?: boolean };

export function LineChart({ label, series, money = false }: LineChartProps) {
  const root = useRef<HTMLDivElement>(null);
  const gradient = useId();
  // 780 is the design width. After mounting we measure, so text keeps its real size on phones.
  const [width, setWidth] = useState(780);
  const [active, setActive] = useState<number | null>(null);

  const height = Math.min(300, Math.max(210, width * 0.385));
  const chart = areaChart(series, { width, height, ...PAD });
  const format = money ? formatMoney : formatInt;
  const last = series.length - 1;
  // The series can get shorter while a point is active (range change), so never trust the old index.
  const index = active === null ? null : Math.min(active, last);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.round(entry.contentRect.width))));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Draw the line again whenever the data (not the width) changes.
  const dataKey = series.map((point) => point.value).join();
  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.fromTo("[data-line]", { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut", clearProps: "all" });
      gsap.from("[data-area]", { opacity: 0, duration: 0.8, delay: 0.4, clearProps: "opacity" });
    });
  }, { dependencies: [dataKey], scope: root, revertOnUpdate: true });

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const ratio = (x - PAD.padX) / (width - PAD.padX * 2);
    setActive(Math.round(Math.min(1, Math.max(0, ratio)) * last));
  }

  function onKeyDown(event: KeyboardEvent) {
    const current = index ?? last;
    const target = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: last }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setActive(Math.min(last, Math.max(0, target)));
  }

  const point = index === null ? null : series[index];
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
      aria-valuetext={`${series[index ?? last].label}: ${format(series[index ?? last].value)}`}
      onKeyDown={onKeyDown}
      onBlur={() => setActive(null)}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="block h-auto w-full touch-pan-y cursor-crosshair"
        aria-hidden
        onPointerMove={onPointerMove}
        onPointerLeave={() => setActive(null)}
      >
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity=".32" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {chart.gridYs.map((y) => <line key={y} x1={PAD.padX} x2={width - PAD.padX} y1={y} y2={y} stroke="var(--border)" />)}
        <path data-area d={chart.area} fill={`url(#${gradient})`} />
        <path data-line d={chart.line} pathLength={1} fill="none" stroke="var(--accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        {chart.ticks.map((tick, i) => (
          <text key={tick.x} x={tick.x} y={height - 6} fill="var(--text-3)" fontSize="11" textAnchor={i === 0 ? "start" : i === chart.ticks.length - 1 ? "end" : "middle"}>{tick.label}</text>
        ))}
        {index !== null && point && (
          <Tooltip at={chart.points[index]} label={point.label} value={format(point.value)} width={width} baseY={chart.baseY} />
        )}
      </svg>
    </div>
  );
}

type TooltipProps = { at: Point; label: string; value: string; width: number; baseY: number };

function Tooltip({ at, label, value, width, baseY }: TooltipProps) {
  const x = Math.max(PAD.padX, Math.min(at.x - TIP.width / 2, width - PAD.padX - TIP.width));
  const above = at.y - TIP.height - 14;
  const y = above < PAD.padTop ? at.y + 16 : above;
  return (
    <g pointerEvents="none">
      <line x1={at.x} x2={at.x} y1={PAD.padTop} y2={baseY} stroke="var(--border-strong)" strokeDasharray="3 4" />
      <circle cx={at.x} cy={at.y} r="7" fill="var(--accent)" opacity=".18" />
      <circle cx={at.x} cy={at.y} r="4.5" fill="var(--accent)" stroke="var(--card)" strokeWidth="2.5" />
      <g transform={`translate(${x},${y})`}>
        <rect width={TIP.width} height={TIP.height} rx="10" fill="var(--card)" stroke="var(--border-strong)" />
        <circle cx="15" cy="17" r="3.5" fill="var(--accent)" />
        <text x="25" y="20.5" fill="var(--text-2)" fontSize="11.5" fontWeight="500">{label}</text>
        <text x="15" y="37" fill="var(--text)" fontSize="15" fontWeight="600">{value}</text>
      </g>
    </g>
  );
}
