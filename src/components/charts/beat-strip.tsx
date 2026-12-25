"use client";

import { gsap, MOTION_OK, useGSAP } from "@/components/motion/gsap";
import type { DayValue } from "@/lib/date-range";
import { oneDecimal, weekdayOf, weeklyBeats, WEEKDAYS } from "@/lib/rhythm";
import { ChartTooltip } from "./chart-tooltip";
import { useChartCursor } from "./use-chart-cursor";

const AXIS = 24;
/** Narrower than this, one beat per day turns into a grey blur, so a beat becomes a week. */
const MIN_SLOT = 3;

type BeatStripProps = {
  series: DayValue[];
  today: string;
  /** Average per finished day: the dashed pair of lines. */
  tempo: number | null;
  /** The busiest day, drawn in amber. */
  best?: string;
  /** What is counted, one and many: ["signup", "signups"]. */
  unit: [string, string];
};

/**
 * The signature chart: every day is a beat around a centre line, and every Monday starts a new measure, like sheet music.
 * The full height of a beat is its value, so a quiet day is a dot and a busy day is tall.
 */
export function BeatStrip({ series, today, tempo, best, unit }: BeatStripProps) {
  const isWeekly = (w: number) => w / series.length < MIN_SLOT;
  const beatsAt = (w: number) => (isWeekly(w) ? weeklyBeats(series, today) : series);
  const { root, width, index, keys, pointer } = useChartCursor((w) => beatsAt(w).length, (x, w) => Math.floor((x / w) * beatsAt(w).length));
  const weekly = isWeekly(width);
  const beats = beatsAt(width);

  const height = width < 480 ? 176 : 232;
  const plot = height - AXIS;
  const middle = plot / 2;
  const max = Math.max(...beats.map((b) => b.value), 1);
  const slot = width / beats.length;
  const thick = Math.min(16, Math.max(1.5, slot * 0.62));
  const size = (value: number) => Math.max(thick, (value / max) * (plot - 12));
  const centre = (i: number) => (i + 0.5) * slot;

  // Monday labels, as many as fit.
  const mondays = weekly ? [] : beats.flatMap((b, i) => (weekdayOf(b.day) === 0 ? [i] : []));
  const every = Math.ceil(64 / (slot * 7));
  const labels = mondays.length ? mondays.filter((_, n) => n % every === 0) : beats.map((_, i) => i).filter((i) => i % Math.ceil(72 / slot) === 0);

  const dataKey = series.map((d) => d.value).join();
  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      // The period plays from left to right, once.
      gsap.from("[data-beat]", { scaleY: 0, opacity: 0, transformOrigin: "50% 50%", duration: 0.55, ease: "back.out(2.4)", stagger: { amount: 0.9 }, clearProps: "all" });
    });
  }, { dependencies: [dataKey], scope: root, revertOnUpdate: true });

  const last = beats.length - 1;
  const reading = index ?? last;
  const isToday = (i: number) => !weekly && beats[i].day === today;
  const name = (i: number) => (weekly ? beats[i].label : `${WEEKDAYS[weekdayOf(beats[i].day)].slice(0, 3)}, ${beats[i].label}${isToday(i) ? ", so far" : ""}`);
  const amount = (i: number) => `${oneDecimal(beats[i].value)} ${beats[i].value === 1 ? unit[0] : unit[1]}${weekly ? " a day" : ""}`;

  return (
    <div>
      <div
        ref={root} role="slider" tabIndex={0} {...keys}
        aria-label={`${unit[1]} ${weekly ? "per week" : "per day"}. Use the arrow keys to read each beat.`}
        aria-valuemin={0} aria-valuemax={last} aria-valuenow={reading} aria-valuetext={`${name(reading)}: ${amount(reading)}`}
      >
        <svg viewBox={`0 0 ${width} ${height}`} className="block h-auto w-full touch-pan-y cursor-crosshair overflow-visible" aria-hidden {...pointer}>
          {mondays.map((i) => <line key={i} x1={i * slot} x2={i * slot} y1={0} y2={plot} stroke="var(--border)" />)}
          <line x1={0} x2={width} y1={middle} y2={middle} stroke="var(--border-strong)" />
          {beats.map((beat, i) => {
            const weekend = !weekly && weekdayOf(beat.day) > 4;
            const h = size(beat.value);
            return (
              <rect
                key={beat.day} data-beat x={centre(i) - thick / 2} y={middle - h / 2} width={thick} height={h} rx={thick / 2}
                className="transition-opacity" opacity={index === null || index === i ? 1 : 0.45}
                {...(isToday(i)
                  ? { fill: "var(--card)", stroke: "var(--accent-2)", strokeWidth: 1.5, strokeDasharray: "3 3" }
                  : { fill: beat.day === best && !weekly ? "var(--beat)" : weekend ? "var(--weekend)" : "var(--accent)" })}
              />
            );
          })}
          {tempo !== null && tempo > 0 && [-1, 1].map((side) => (
            <line key={side} x1={0} x2={width} y1={middle + (side * size(tempo)) / 2} y2={middle + (side * size(tempo)) / 2} stroke="var(--text-2)" strokeDasharray="2 5" />
          ))}
          {labels.map((i) => (centre(i) < width - 36) && (
            <text key={i} x={i * slot + 1} y={height - 4} fill="var(--text-3)" fontSize="11">{weekly ? beats[i].label.split(" – ")[0] : beats[i].label}</text>
          ))}
          {index !== null && <ChartTooltip x={centre(reading)} y={Math.max(52, middle - size(beats[reading].value) / 2)} label={name(reading)} value={amount(reading)} width={width} pad={0} top={-12} />}
        </svg>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11.5px] text-fg-3">
        {weekly ? <Key swatch="bg-accent">Daily average of 7 days</Key> : <><Key swatch="bg-accent">Weekday</Key><Key swatch="bg-(--weekend)">Weekend</Key>{best && <Key swatch="bg-(--beat)">Busiest day</Key>}</>}
        {!weekly && series[series.length - 1].day === today && <Key swatch="border border-dashed border-accent-2">Today so far</Key>}
        {tempo !== null && <li className="flex items-center gap-1.5"><span className="w-4 border-t border-dashed border-fg-2" />Average day</li>}
      </ul>
    </div>
  );
}

function Key({ swatch, children }: { swatch: string; children: string }) {
  return <li className="flex items-center gap-1.5"><span className={`h-3 w-[7px] rounded-full ${swatch}`} />{children}</li>;
}
